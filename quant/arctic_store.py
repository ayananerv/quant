from __future__ import annotations

import threading
from concurrent.futures import ThreadPoolExecutor, as_completed

import arcticdb as adb
import pandas as pd

from quant.config import config
from quant.s3_client import s3_client

_WRITE_PARALLELISM = 8
_progress_lock = threading.Lock()
_progress_counter = 0


class ArcticStore:
    def __init__(self) -> None:
        self._lib: adb.Library | None = None

    @property
    def lib(self) -> adb.Library:
        if self._lib is None:
            ac = adb.Arctic(config.arctic_s3_uri)
            self._lib = ac.get_library(
                config.library_name,
                create_if_missing=True,
            )
        return self._lib

    def _write_batch(self, items: list[tuple[str, pd.DataFrame]]) -> int:
        global _progress_counter
        count = 0
        for code, df_indexed in items:
            self.lib.write(code, df_indexed)
            count += 1
            with _progress_lock:
                _progress_counter += 1
                if _progress_counter % 500 == 0:
                    print(f"  Written {_progress_counter} symbols...")
        return count

    def import_from_parquet(self) -> int:
        prefix = f"{config.raw_s3_uri}/"
        all_files = s3_client.fs.find(prefix)
        parquet_files = sorted([f for f in all_files if f.endswith(".parquet")])

        if not parquet_files:
            print("No parquet files found in raw bucket.")
            return 0

        print(f"Found {len(parquet_files)} parquet files. Reading and grouping by stock...")

        frames: list[pd.DataFrame] = []
        for i, pf in enumerate(parquet_files):
            if i % 500 == 0:
                print(f"  Reading file {i + 1}/{len(parquet_files)}...")
            with s3_client.fs.open(pf, "rb") as f:
                df = pd.read_parquet(f)
                df["date"] = pd.to_datetime(df["date"], format="%Y%m%d")
                frames.append(df)

        combined = pd.concat(frames, ignore_index=True)
        combined = combined.sort_values(["code", "date"]).reset_index(drop=True)

        total_stocks = combined["code"].nunique()
        print(f"Total rows: {len(combined):,}")
        print(f"Unique stocks: {total_stocks}")
        print(f"Writing {total_stocks} symbols to ArcticDB ({_WRITE_PARALLELISM} threads)...")

        batches: list[list[tuple[str, pd.DataFrame]]] = [[] for _ in range(_WRITE_PARALLELISM)]
        for idx, (code, group_df) in enumerate(combined.groupby("code")):
            df_indexed = group_df.set_index("date").drop(columns=["code"])
            batches[idx % _WRITE_PARALLELISM].append((code, df_indexed))

        global _progress_counter
        _progress_counter = 0
        total_written = 0

        with ThreadPoolExecutor(max_workers=_WRITE_PARALLELISM) as executor:
            futures = {executor.submit(self._write_batch, batch): i for i, batch in enumerate(batches)}
            for future in as_completed(futures):
                total_written += future.result()

        print(f"ArcticDB import complete. {total_written} symbols written.")
        return total_written

    def list_symbols(self) -> list[str]:
        return self.lib.list_symbols()

    def read_symbol(self, code: str) -> pd.DataFrame:
        return self.lib.read(code).data

    def get_symbol_date_range(self, code: str) -> tuple[str, str]:
        df = self.read_symbol(code)
        dates = df.index
        return (
            str(dates.min().date()),
            str(dates.max().date()),
        )


arctic_store = ArcticStore()
