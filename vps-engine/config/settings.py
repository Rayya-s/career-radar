import os
from dataclasses import dataclass, field
from typing import List
from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Settings:
    telegram_bot_token: str = os.getenv("TELEGRAM_BOT_TOKEN", "")
    default_chat_id: str = os.getenv("DEFAULT_CHAT_ID", "")
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")
    gemini_models: List[str] = field(
        default_factory=lambda: [
            m.strip()
            for m in os.getenv("GEMINI_MODELS", "gemini-2.5-flash-lite,gemini-2.5-flash").split(",")
            if m.strip()
        ]
    )
    gas_webapp_url: str = os.getenv("GAS_WEBAPP_URL", "")
    gas_api_token: str = os.getenv("GAS_API_TOKEN", "")
    sqlite_db_path: str = os.getenv("SQLITE_DB_PATH", "data/radar_cache.db")
    scan_interval_minutes: int = int(os.getenv("SCAN_INTERVAL_MINUTES", "120"))
    quiet_hour_start: int = int(os.getenv("QUIET_HOUR_START", "22"))
    quiet_hour_end: int = int(os.getenv("QUIET_HOUR_END", "7"))
    digest_hour: int = int(os.getenv("DIGEST_HOUR", "7"))
    digest_minute: int = int(os.getenv("DIGEST_MINUTE", "30"))
    timezone: str = "Asia/Jakarta"


settings = Settings()