import hashlib
import re
import sqlite3
from pathlib import Path
from typing import Optional


def _normalize_text(value: str) -> str:
    cleaned = re.sub(r"[^a-z0-9]+", " ", (value or "").lower()).strip()
    return re.sub(r"\s+", " ", cleaned)


class SQLiteCache:
    def __init__(self, db_path: str = "data/radar_cache.db", timezone: str = "Asia/Jakarta") -> None:
        self.db_path = Path(db_path)
        self.timezone = timezone
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS seen_entries (
                    entry_key TEXT PRIMARY KEY,
                    source_key TEXT,
                    seen_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
            conn.commit()

    def is_seen(self, key: str) -> bool:
        if not key:
            return False
        with self._connect() as conn:
            row = conn.execute(
                "SELECT 1 FROM seen_entries WHERE entry_key = ? LIMIT 1",
                (str(key),),
            ).fetchone()
            return row is not None

    def mark_seen(self, key: str, source_key: str = "") -> None:
        if not key:
            return
        with self._connect() as conn:
            conn.execute(
                """
                INSERT OR IGNORE INTO seen_entries (entry_key, source_key)
                VALUES (?, ?)
                """,
                (str(key), str(source_key or "")),
            )
            conn.commit()

    @staticmethod
    def build_job_fingerprint(perusahaan: str, posisi: str, kontak: str = "") -> str:
        comp = _normalize_text(perusahaan)
        role = _normalize_text(posisi)
        contact = _normalize_text(kontak)
        raw = f"{comp}|{role}|{contact}"
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()

    def is_job_duplicate(self, perusahaan: str, posisi: str, kontak: str = "") -> bool:
        return self.is_seen(self.build_job_fingerprint(perusahaan, posisi, kontak))

    def mark_job_seen(self, perusahaan: str, posisi: str, kontak: str = "") -> Optional[str]:
        fp = self.build_job_fingerprint(perusahaan, posisi, kontak)
        self.mark_seen(fp, "job_fingerprint")
        return fp


RadarCache = SQLiteCache
