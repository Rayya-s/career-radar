import json
import logging
import re
from typing import Any, Dict, Optional

import httpx

from config.settings import settings

logger = logging.getLogger("career-radar.gemini")


def _extract_json_block(raw_text: str) -> Dict[str, Any]:
    cleaned = raw_text.strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    match = re.search(r"\{.*\}", cleaned, flags=re.DOTALL)
    json_str = match.group(0) if match else cleaned
    return json.loads(json_str)


class GeminiExtractor:
    def __init__(self) -> None:
        self.api_key = settings.gemini_api_key
        self.models = settings.gemini_models

    def _build_prompt(
        self, post_text: str, user: Dict[str, Any], source_label: str
    ) -> str:
        nama = user.get("nama") or "Kandidat"
        kategori = user.get("kategori") or "Umum"
        keywords = user.get("keywords") or "-"
        must_kw = user.get("must_keywords") or "-"
        area_filter = user.get("area_filter") or "Jabodetabek"
        work_mode_filter = user.get("work_mode_filter") or "Semua"

        return f"""
Kamu adalah asisten ekstraksi lowongan kerja. Analisis teks lowongan di bawah ini untuk profil pencari kerja berikut:
- Nama: {nama}
- Kategori Peran: {kategori}
- Kata Kunci Utama: {keywords}
- Kata Kunci Wajib: {must_kw}
- Preferensi Area: {area_filter}
- Preferensi Mode Kerja: {work_mode_filter}
- Sumber: {source_label}

Kembalikan HANYA satu objek JSON valid tanpa markdown tambahan dengan struktur persis ini:
{{
  "is_relevant": true,
  "match_score": 0,
  "match_reason": "",
  "perusahaan": "",
  "posisi": "",
  "daerah": "",
  "alamat": "",
  "work_mode": "WFO",
  "experience_level": "",
  "syarat_singkat": "",
  "email_hrd": "",
  "format_subjek": "",
  "apply_channel": "",
  "red_flag_status": "SAFE",
  "red_flag_reason": ""
}}

Aturan pengisian:
- `match_score`: angka bulat 0-100 berdasarkan kesesuaian peran, kata kunci, area, dan mode kerja profil.
- `match_reason`: 1 kalimat singkat alasan kecocokan atau ketidakcocokan.
- `work_mode`: pilih salah satu dari "WFO", "Hybrid", "Remote", atau "Tidak dirinci".
- `experience_level`: contoh "Fresh Graduate", "1-2 tahun", "3+ tahun", "Min. SMA/SMK", atau "Tidak dirinci".
- `apply_channel`: sebutkan jalur lamaran (misalnya "Email HRD", "Form/Link", "WhatsApp", atau "DM/Lainnya").
- `red_flag_status`: gunakan "SAFE" jika wajar, atau "WARNING" jika ada indikasi biaya/deposit, data sensitif mencurigakan, atau domain tidak resmi mencolok.
- Jika bagian tidak tercantum, isi string kosong "" atau "Tidak dirinci".

Teks Lowongan:
\"\"\"
{post_text[:3500]}
\"\"\"
""".strip()

    async def extract(
        self, post_text: str, user: Dict[str, Any], source_label: str = ""
    ) -> Optional[Dict[str, Any]]:
        prompt = self._build_prompt(post_text, user, source_label)
        payload = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {
                "responseMimeType": "application/json",
                "temperature": 0.1,
            },
        }

        async with httpx.AsyncClient(timeout=25.0) as client:
            for model in self.models:
                url = (
                    f"https://generativelanguage.googleapis.com/v1beta/models/"
                    f"{model}:generateContent?key={self.api_key}"
                )
                try:
                    resp = await client.post(url, json=payload)
                    resp.raise_for_status()
                    data = resp.json()
                    parts = (
                        data.get("candidates", [{}])[0]
                        .get("content", {})
                        .get("parts", [])
                    )
                    raw_text = "".join(p.get("text", "") for p in parts).strip()
                    parsed = _extract_json_block(raw_text)

                    try:
                        score = int(parsed.get("match_score", 0))
                    except (TypeError, ValueError):
                        score = 0
                    parsed["match_score"] = max(0, min(100, score))
                    return parsed
                except httpx.HTTPStatusError as exc:
                    status = exc.response.status_code if exc.response else "unknown"
                    logger.warning("Gagal memanggil model %s: HTTP %s", model, status)
                except Exception as exc:
                    logger.warning("Error ekstraksi model %s: %s", model, exc)

        return None