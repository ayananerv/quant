from __future__ import annotations

import os
from dataclasses import dataclass, field


@dataclass
class S3Config:
    endpoint: str = os.getenv("S3_ENDPOINT", "http://127.0.0.1:9000")
    access_key: str = os.getenv("S3_ACCESS_KEY", "minioadmin")
    secret_key: str = os.getenv("S3_SECRET_KEY", "minioadmin")
    region: str = os.getenv("S3_REGION", "us-east-1")
    secure: bool = False

    @property
    def s3fs_kwargs(self) -> dict:
        return {
            "key": self.access_key,
            "secret": self.secret_key,
            "client_kwargs": {"endpoint_url": self.endpoint},
            "config_kwargs": {"region_name": self.region},
        }


@dataclass
class ArcticDBConfig:
    s3: S3Config = field(default_factory=S3Config)
    raw_bucket: str = os.getenv("RAW_BUCKET", "test")
    raw_prefix: str = os.getenv("RAW_PREFIX", "1d_price")
    arctic_bucket: str = os.getenv("ARCTIC_BUCKET", "test")
    arctic_prefix: str = os.getenv("ARCTIC_PREFIX", "arcticdb")
    library_name: str = os.getenv("ARCTIC_LIBRARY", "a_stock_daily")

    @property
    def raw_s3_uri(self) -> str:
        return f"s3://{self.raw_bucket}/{self.raw_prefix}"

    @property
    def arctic_s3_uri(self) -> str:
        s3 = self.s3
        from urllib.parse import urlparse
        parsed = urlparse(s3.endpoint)
        host = parsed.hostname or "127.0.0.1"
        port = parsed.port or 9000
        params = (
            f"port={port}"
            f"&region={s3.region}"
            f"&access={s3.access_key}"
            f"&secret={s3.secret_key}"
            f"&path_prefix={self.arctic_prefix}"
            f"&force_uri_lib_config=true"
            f"&use_virtual_addressing=false"
        )
        return f"s3://{host}:{self.arctic_bucket}?{params}"


config = ArcticDBConfig()
