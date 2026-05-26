from __future__ import annotations

import s3fs

from quant.config import S3Config, config


class S3Client:
    def __init__(self, cfg: S3Config | None = None) -> None:
        self._cfg = cfg or config.s3
        self._fs: s3fs.S3FileSystem | None = None

    @property
    def fs(self) -> s3fs.S3FileSystem:
        if self._fs is None:
            self._fs = s3fs.S3FileSystem(**self._cfg.s3fs_kwargs)
        return self._fs

    def upload_file(self, local_path: str, s3_path: str) -> None:
        self.fs.put(local_path, s3_path)

    def list_files(self, prefix: str) -> list[str]:
        return self.fs.ls(prefix)

    def exists(self, path: str) -> bool:
        return self.fs.exists(path)

    def mkdirs(self, path: str) -> None:
        self.fs.mkdirs(path, exist_ok=True)

    def open(self, path: str, mode: str = "rb"):
        return self.fs.open(path, mode)


s3_client = S3Client()
