import asyncio
import logging
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from apscheduler.triggers.interval import IntervalTrigger
from config.settings import settings
from database.sqlite_cache import SQLiteCache
from scrapers.rss_parser import RSSScraper
from scrapers.telegram_web import TelegramWebScraper
from services.gemini_extractor import GeminiExtractor
from services.geo_matcher import match_users_for_post
from services.sheets_client import SheetsClient
from services.telegram_notifier import TelegramNotifier

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logging.getLogger("httpx").setLevel(logging.WARNING)
logger = logging.getLogger("career-radar")


class CareerRadarEngine:
    def __init__(self):
        self.cache = SQLiteCache(settings.sqlite_db_path, settings.timezone)
        self.sheets = SheetsClient()
        self.extractor = GeminiExtractor()
        self.notifier = TelegramNotifier(self.cache)
        self.scrapers = {
            "telegram_web": TelegramWebScraper(),
            "rss": RSSScraper(),
        }

    async def run_scan_cycle(self) -> None:
        logger.info("Memulai siklus pemindaian loker...")
        try:
            users, sources = await asyncio.to_thread(self.sheets.fetch_configs)
        except Exception as exc:
            logger.error("Gagal membaca konfigurasi dari Google Sheets: %s", exc)
            return

        active_users = [u for u in users if u.get("aktif")]
        active_sources = [s for s in sources if s.get("aktif")]

        if not active_users or not active_sources:
            logger.info("Belum ada user aktif atau sumber aktif di Google Sheets.")
            return

        new_jobs_count = 0

        for src in active_sources:
            src_type = str(src.get("tipe", "telegram_web")).strip()
            target = str(src.get("target", "")).strip()
            label = str(src.get("label") or target).strip()

            scraper = self.scrapers.get(src_type)
            if not scraper or not target:
                continue

            posts = await scraper.fetch(target, label)
            for post in posts:
                if self.cache.is_seen(post.unique_id):
                    continue

                self.cache.mark_seen(post.unique_id, post.source_label)

                matched_users = match_users_for_post(post.raw_text, active_users)
                if not matched_users:
                    continue

                post_url = getattr(post, "post_url", "") or getattr(post, "url", "") or ""

                for user in matched_users:
                    extracted = await self.extractor.extract(
                        post.raw_text, user=user, source_label=post.source_label
                    )
                    if not extracted or not extracted.get("is_valid_job", extracted.get("is_relevant", True)):
                        continue

                    min_score = int(user.get("min_match_score") or 60)
                    score = int(extracted.get("match_score") or 0)
                    if score < min_score:
                        continue

                    user_key = str(user.get("user_id") or user.get("nama") or "default").strip().lower()
                    dedup_job_key = (
                        f"{user_key}|"
                        f"{str(extracted.get('perusahaan') or '').strip().lower()}|"
                        f"{str(extracted.get('posisi') or '').strip().lower()}|"
                        f"{str(extracted.get('daerah') or '').strip().lower()}"
                    )
                    if self.cache.is_seen(dedup_job_key):
                        continue
                    self.cache.mark_seen(dedup_job_key, post.source_label)

                    await asyncio.to_thread(
                        self.sheets.append_job,
                        user,
                        extracted,
                        post.source_label,
                        post_url,
                    )
                    await self.notifier.dispatch_job_alert(
                        user,
                        extracted,
                        post.source_label,
                        post_url=post_url,
                    )
                    new_jobs_count += 1

        logger.info("Siklus selesai. Loker baru ditambahkan: %d", new_jobs_count)


async def main() -> None:
    engine = CareerRadarEngine()

    await engine.run_scan_cycle()

    scheduler = AsyncIOScheduler(timezone=settings.timezone)
    scheduler.add_job(
        engine.run_scan_cycle,
        trigger=IntervalTrigger(minutes=settings.scan_interval_minutes),
        id="scan_jobs",
        replace_existing=True,
    )
    scheduler.add_job(
        engine.notifier.flush_morning_digest,
        trigger=CronTrigger(hour=settings.digest_hour, minute=settings.digest_minute),
        id="morning_digest",
        replace_existing=True,
    )
    scheduler.start()
    logger.info("Career Radar Engine aktif (Interval: %d menit).", settings.scan_interval_minutes)

    try:
        while True:
            await asyncio.sleep(3600)
    except (KeyboardInterrupt, SystemExit):
        scheduler.shutdown()


if __name__ == "__main__":
    asyncio.run(main())