from __future__ import annotations

import argparse
import subprocess
import tempfile
import zipfile
from pathlib import Path

from quant.config import config


def _should_skip(name: str) -> bool:
    skip_patterns = ("__MACOSX", "/._", ".DS_Store")
    return any(p in name for p in skip_patterns)


def extract_and_upload(zip_path: str | Path) -> None:
    zip_path = Path(zip_path)
    if not zip_path.exists():
        raise FileNotFoundError(f"Zip file not found: {zip_path}")

    with tempfile.TemporaryDirectory(prefix="quant_import_") as tmpdir:
        tmp = Path(tmpdir)
        output_root = tmp / config.raw_prefix

        with zipfile.ZipFile(zip_path) as outer_zip:
            year_zips = [
                n
                for n in outer_zip.namelist()
                if "/20" in n and n.endswith(".zip") and not _should_skip(n)
            ]
            print(f"Found {len(year_zips)} year archives")
            outer_zip.extractall(tmp)

        for junk in sorted(output_root.glob("._*")):
            junk.unlink()
            print(f"  Removed junk: {junk.name}")

        total_files = 0
        for year_zip_rel in sorted(year_zips):
            year = year_zip_rel.split("/")[1].replace(".zip", "")
            year_zip_path = tmp / year_zip_rel
            year_dir = output_root / year

            if not year_zip_path.exists():
                print(f"  Skipping missing: {year_zip_path}")
                continue

            with zipfile.ZipFile(year_zip_path) as yz:
                parquet_files = [
                    n
                    for n in yz.namelist()
                    if n.endswith(".parquet") and not _should_skip(n)
                ]
                print(f"  Year {year}: {len(parquet_files)} parquet files")
                year_dir.mkdir(parents=True, exist_ok=True)

                for pf in parquet_files:
                    yz.extract(pf, year_dir)
                    extracted = year_dir / pf
                    target = year_dir / Path(pf).name
                    if extracted != target:
                        extracted.rename(target)
                    total_files += 1

        print(f"Extraction complete: {total_files} parquet files")
        print(f"Uploading to MinIO via mc ({config.raw_s3_uri})...")

        subprocess.run(
            [
                "mc", "cp", "--recursive",
                f"{output_root}/",
                f"local/{config.raw_bucket}/{config.raw_prefix}/",
            ],
            check=True,
        )

        print("Upload complete.")


def import_to_arctic() -> None:
    from quant.arctic_store import arctic_store

    print("Importing parquet data from MinIO to ArcticDB...")
    count = arctic_store.import_from_parquet()
    print(f"ArcticDB import complete: {count} symbols")


def main() -> None:
    parser = argparse.ArgumentParser(description="Import A-share data")
    sub = parser.add_subparsers(dest="command")

    upload_p = sub.add_parser("upload", help="Extract zip and upload to MinIO")
    upload_p.add_argument("zip_path", nargs="?", default="/tmp/1d_price.zip")

    sub.add_parser("arctic", help="Import from MinIO into ArcticDB")

    args = parser.parse_args()

    if args.command == "upload":
        extract_and_upload(args.zip_path)
    elif args.command == "arctic":
        import_to_arctic()
    else:
        parser.print_help()


if __name__ == "__main__":
    main()
