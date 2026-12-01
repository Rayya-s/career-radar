import logging
from typing import List
import httpx
from bs4 import BeautifulSoup
from scrapers.base_scraper import BaseScraper, RawJobPost

logger = logging.getLogger(__name__)


class RSSScraper(BaseScraper):
    async def fetch(self, target: str, label: str) -> List[RawJobPost]:
        posts: List[RawJobPost] = []
        try:
            async with httpx.AsyncClient(timeout=20.0, follow_redirects=True) as client:
                resp = await client.get(target.strip())
                resp.raise_for_status()
        except Exception as exc:
            logger.warning("Gagal mengambil RSS %s: %s", target, exc)
            return posts

        soup = BeautifulSoup(resp.text, "html.parser")
        items = soup.find_all(["item", "entry"])[:15]

        for item in items:
            title = item.find("title").get_text(strip=True) if item.find("title") else ""
            desc_tag = item.find(["description", "summary", "content"])
            desc = BeautifulSoup(desc_tag.get_text(), "html.parser").get_text("\n", strip=True) if desc_tag else ""
            link_tag = item.find("link")
            link = ""
            if link_tag:
                link = link_tag.get("href") or link_tag.get_text(strip=True)

            combined = f"{title}\n{desc}".strip()
            if len(combined) < 40:
                continue

            posts.append(
                RawJobPost(
                    unique_id=f"rss:{link or title}",
                    source_label=label or "RSS Feed",
                    raw_text=combined,
                    post_url=link or target,
                )
            )

        return posts