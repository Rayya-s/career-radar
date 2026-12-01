import logging
from typing import List
import httpx
from bs4 import BeautifulSoup
from scrapers.base_scraper import BaseScraper, RawJobPost

logger = logging.getLogger(__name__)

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36"
    )
}


class TelegramWebScraper(BaseScraper):
    async def fetch(self, target: str, label: str) -> List[RawJobPost]:
        username = target.strip().lstrip("@").replace("https://t.me/s/", "").replace("https://t.me/", "")
        url = f"https://t.me/s/{username}"
        posts: List[RawJobPost] = []

        try:
            async with httpx.AsyncClient(headers=HEADERS, timeout=20.0, follow_redirects=True) as client:
                resp = await client.get(url)
                resp.raise_for_status()
        except Exception as exc:
            logger.warning("Gagal mengambil channel %s: %s", username, exc)
            return posts

        soup = BeautifulSoup(resp.text, "html.parser")
        messages = soup.select(".tgme_widget_message")

        for msg in messages[-15:]:
            data_post = msg.get("data-post", "")
            text_el = msg.select_one(".tgme_widget_message_text")
            if not text_el:
                continue

            raw_text = text_el.get_text("\n", strip=True)
            if len(raw_text) < 40:
                continue

            date_link = msg.select_one("a.tgme_widget_message_date")
            post_url = date_link["href"] if date_link and date_link.has_attr("href") else url

            posts.append(
                RawJobPost(
                    unique_id=f"tg:{data_post or raw_text[:60]}",
                    source_label=label or f"@{username}",
                    raw_text=raw_text,
                    post_url=post_url,
                )
            )

        return posts