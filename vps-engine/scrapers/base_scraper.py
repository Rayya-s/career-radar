from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import List


@dataclass
class RawJobPost:
    unique_id: str
    source_label: str
    raw_text: str
    post_url: str


class BaseScraper(ABC):
    @abstractmethod
    async def fetch(self, target: str, label: str) -> List[RawJobPost]:
        raise NotImplementedError