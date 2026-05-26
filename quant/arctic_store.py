from __future__ import annotations

import arcticdb as adb
import pandas as pd

from quant.config import config
from quant.s3_client import s3_client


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

    def import_from_parquet(self) -> int:
        prefix = f"{config.raw_s3_uri}/"
        all_files = s3_client.fs.ls(prefix, detail=False)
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

        print(f"Total rows: {len(combined):,}")
        print(f"Unique stocks: {combined['code'].nunique()}")
        print(f"Writing {combined['code'].nunique()} symbols to ArcticDB...")

        symbols_written = 0
        for code, group_df in combined.groupby("code"):
            df_indexed = group_df.set_index("date").drop(columns=["code"])
            self.lib.write(code, df_indexed)
            symbols_written += 1
            if symbols_written % 500 == 0:
                print(f"  Written {symbols_written} symbols...")

        print(f"ArcticDB import complete. {symbols_written} symbols written.")
        return symbols_written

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
