import re
from typing import Any, Dict, List, Set

SYNONYM_GROUPS: List[Set[str]] = [
    {"it", "information technology", "it support", "helpdesk", "sysadmin", "system administrator", "network", "jaringan", "security", "soc", "cybersecurity", "devops", "infrastructure"},
    {"legal", "hukum", "advokat", "paralegal", "compliance", "kepatuhan", "contract", "kontrak", "corporate legal"},
    {"admin", "administrasi", "staff admin", "tata usaha", "data entry", "sekretaris", "front office", "resepsionis"},
    {"finance", "keuangan", "accounting", "akuntansi", "akuntan", "tax", "pajak", "audit", "treasury", "billing"},
    {"hr", "human resource", "human resources", "hc", "human capital", "people", "recruitment", "rekrutmen", "ga", "general affair", "general affairs"},
    {"engineer", "engineering", "teknik", "mekanik", "elektro", "sipil", "maintenance", "teknisi", "produksi"},
    {"marketing", "digital marketing", "sosmed", "social media", "konten", "content", "seo", "sem", "brand"},
    {"sales", "penjualan", "account executive", "ae", "business development", "bd", "relationship manager"},
]

JABODETABEK_AREAS = [
    "jabodetabek", "jakarta", "jakpus", "jakbar", "jaksel", "jaktim", "jakut",
    "bogor", "depok", "tangerang", "tangsel", "tangerang selatan", "bekasi", "cikarang",
]


def _split_csv(value: Any) -> List[str]:
    if not value:
        return []
    if isinstance(value, (list, tuple, set)):
        items = [str(v) for v in value]
    else:
        items = re.split(r"[,;\n]+", str(value))
    return [re.sub(r"\s+", " ", item.strip().lower()) for item in items if item.strip()]


def expand_with_synonyms(terms: List[str]) -> List[str]:
    expanded: List[str] = []
    seen: Set[str] = set()

    for term in terms:
        if term not in seen:
            expanded.append(term)
            seen.add(term)

        for group in SYNONYM_GROUPS:
            if term in group or any(re.search(rf"\b{re.escape(term)}\b", g) for g in group):
                for syn in group:
                    if syn not in seen:
                        expanded.append(syn)
                        seen.add(syn)
    return expanded


def _contains_term(text: str, term: str) -> bool:
    if not term:
        return False
    pattern = rf"(?<!\w){re.escape(term)}(?!\w)"
    return re.search(pattern, text) is not None


def detect_work_mode(text: str) -> str:
    lower = (text or "").lower()
    if any(k in lower for k in ("remote", "wfh", "work from home", "jarak jauh")):
        return "Remote"
    if any(k in lower for k in ("hybrid", "wfa", "fleksibel")):
        return "Hybrid"
    return "WFO"


def is_area_match(text: str, area_filter: str) -> bool:
    lower = (text or "").lower()
    area_clean = (area_filter or "").strip().lower()

    if not area_clean or area_clean in ("semua", "all", "nasional", "indonesia", "any"):
        return True

    if detect_work_mode(lower) == "Remote":
        return True

    if area_clean == "jabodetabek":
        return any(city in lower for city in JABODETABEK_AREAS)

    requested_areas = _split_csv(area_clean)
    return any(req in lower for req in requested_areas)


def is_work_mode_match(post_text: str, work_mode_filter: str) -> bool:
    mode_filter = (work_mode_filter or "Semua").strip().lower()
    if not mode_filter or mode_filter in ("semua", "all", "any"):
        return True
    detected = detect_work_mode(post_text).lower()
    return mode_filter == detected


def match_post_to_user(post_text: str, user: Dict[str, Any]) -> bool:
    text_lower = (post_text or "").lower()
    if not text_lower.strip():
        return False

    negatives = _split_csv(user.get("negative_keywords"))
    if any(_contains_term(text_lower, neg) for neg in negatives):
        return False

    if not is_area_match(text_lower, str(user.get("area_filter") or "")):
        return False

    if not is_work_mode_match(text_lower, str(user.get("work_mode_filter") or "")):
        return False

    must_terms = expand_with_synonyms(_split_csv(user.get("must_keywords")))
    if must_terms and not any(_contains_term(text_lower, m) for m in must_terms):
        return False

    raw_keywords = _split_csv(user.get("keywords"))
    if not raw_keywords:
        return True

    all_keywords = expand_with_synonyms(raw_keywords)
    return any(_contains_term(text_lower, kw) for kw in all_keywords)

def match_users_for_post(post_text: str, users: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    return [u for u in users if match_post_to_user(post_text, u)]