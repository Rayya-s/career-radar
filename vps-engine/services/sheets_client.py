from typing import Any, Dict, List, Tuple

import httpx

from config.settings import settings


def _get_field(obj: Any, key: str, default: Any = "") -> Any:
    if isinstance(obj, dict):
        return obj.get(key, default)
    return getattr(obj, key, default)


class SheetsClient:
    def __init__(self) -> None:
        self.webapp_url = settings.gas_webapp_url
        self.api_token = settings.gas_api_token

    def fetch_configs(self) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
        with httpx.Client(timeout=30.0, follow_redirects=True) as client:
            resp = client.get(self.webapp_url, params={"token": self.api_token})
            resp.raise_for_status()
            body = resp.json()

        if body.get("status") != "ok":
            raise RuntimeError(body.get("message", "Gagal mengambil config dari GAS"))

        data = body.get("data", {})
        return data.get("users", []), data.get("sources", [])

    def append_job(
        self,
        user: Any,
        extracted: Dict[str, Any],
        source_label: str = "",
        post_url: str = "",
    ) -> Dict[str, Any]:
        nama_user = _get_field(user, "nama", "Umum") or "Umum"
        kategori_user = (
            extracted.get("kategori")
            or _get_field(user, "kategori", "General")
            or "General"
        )
        contact_info = extracted.get("email_hrd") or extracted.get("apply_channel") or ""

        payload = {
            "token": self.api_token,
            "action": "append_job",
            "payload": {
                "target_user": nama_user,
                "kategori": kategori_user,
                "perusahaan": extracted.get("perusahaan") or "-",
                "posisi": extracted.get("posisi") or "-",
                "daerah": extracted.get("daerah") or "Jabodetabek",
                "alamat": extracted.get("alamat") or "",
                "syarat_singkat": extracted.get("syarat_singkat") or "",
                "email_hrd": extracted.get("email_hrd") or "",
                "format_subjek": extracted.get("format_subjek") or "",
                "red_flag_status": extracted.get("red_flag_status") or "SAFE",
                "red_flag_reason": extracted.get("red_flag_reason") or "",
                "sumber": source_label,
                "match_score": int(extracted.get("match_score") or 0),
                "match_reason": extracted.get("match_reason") or "",
                "work_mode": extracted.get("work_mode") or "WFO",
                "experience_level": extracted.get("experience_level") or "",
                "apply_channel": contact_info,
                "post_url": post_url or extracted.get("post_url") or "",
            },
        }

        with httpx.Client(timeout=30.0, follow_redirects=True) as client:
            resp = client.post(self.webapp_url, json=payload)
            resp.raise_for_status()
            body = resp.json()

        if body.get("status") != "ok":
            raise RuntimeError(body.get("message", "Gagal menyimpan loker ke GAS"))

        return body