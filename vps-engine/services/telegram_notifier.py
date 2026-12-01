import html
import logging
from typing import Any, Dict, Optional

import httpx

from config.settings import settings

logger = logging.getLogger("career-radar.telegram")


def _esc(val: Any, fallback: str = "-") -> str:
    text = str(val).strip() if val is not None else ""
    if not text:
        text = fallback
    return html.escape(text, quote=True)


class TelegramNotifier:
    def __init__(self, cache: Any = None) -> None:
        self.cache = cache
        self.bot_token = settings.telegram_bot_token
        self.default_chat_id = settings.default_chat_id

    async def dispatch_job_alert(
        self,
        user: Dict[str, Any],
        extracted: Dict[str, Any],
        source_label: str = "",
        post_url: str = "",
        chat_id: Optional[str] = None,
    ) -> bool:
        return await self.send_job_alert(
            user=user,
            extracted=extracted,
            source_label=source_label,
            post_url=post_url,
            chat_id=chat_id,
        )

    async def send_job_alert(
        self,
        user: Dict[str, Any],
        extracted: Dict[str, Any],
        source_label: str = "",
        post_url: str = "",
        chat_id: Optional[str] = None,
    ) -> bool:
        target_chat = (
            str(chat_id).strip()
            if chat_id and str(chat_id).strip()
            else str(user.get("telegram_chat_id") or "").strip()
        )
        if not target_chat or target_chat.lower() == "default":
            target_chat = str(self.default_chat_id or "").strip()

        if not self.bot_token or not target_chat:
            logger.warning("Token atau chat_id Telegram belum dikonfigurasi.")
            return False

        nama = _esc(user.get("nama"), "Pencari Kerja")
        kategori = _esc(user.get("kategori"), "Umum")
        score = int(extracted.get("match_score") or 0)
        reason = _esc(extracted.get("match_reason"), "")
        perusahaan = _esc(extracted.get("perusahaan"), "-")
        posisi = _esc(extracted.get("posisi"), "-")
        daerah = _esc(extracted.get("daerah"), "Tidak dirinci")
        alamat = _esc(extracted.get("alamat"), "Tidak dirinci")
        work_mode = _esc(extracted.get("work_mode"), "WFO")
        exp_level = _esc(extracted.get("experience_level"), "Tidak dirinci")
        syarat = _esc(extracted.get("syarat_singkat"), "-")
        email_hrd = _esc(extracted.get("email_hrd"), "")
        subjek = _esc(extracted.get("format_subjek"), "")
        apply_ch = _esc(extracted.get("apply_channel"), "")
        sumber = _esc(source_label, "-")

        red_flag = str(extracted.get("red_flag_status") or "SAFE").upper()
        red_reason = _esc(extracted.get("red_flag_reason"), "")
        status_badge = (
            f"⚠️ Peringatan ({red_reason or 'Cek Detail'})"
            if red_flag != "SAFE"
            else "🟢 Aman / Wajar"
        )

        lines = [
            f"📌 <b>INFO LOKER BARU</b> — Untuk: <b>{nama}</b> ({kategori})",
            f"🎯 Kecocokan: <b>{score}%</b> | 🏢 Kerja: <b>{work_mode}</b> | 🎓 Level: <b>{exp_level}</b>",
            f"🛡️ Status: {status_badge}",
            "",
            f"🏢 Perusahaan: <b>{perusahaan}</b>",
            f"💼 Posisi: <b>{posisi}</b>",
            f"📍 Daerah: {daerah}",
            f"🗺️ Alamat: {alamat}",
            f"📋 Syarat: {syarat}",
        ]

        if reason:
            lines.append(f"💡 Alasan Cocok: {reason}")
        if email_hrd:
            lines.append(f"📧 Kontak/Email: <code>{email_hrd}</code>")
        if subjek:
            lines.append(f"📝 Subjek Lamaran: <code>{subjek}</code>")
        if apply_ch and not email_hrd:
            lines.append(f"📨 Jalur Lamar: {apply_ch}")
        if post_url:
            safe_url = html.escape(post_url.strip(), quote=True)
            lines.append(f"🔗 Link Post: <a href=\"{safe_url}\">Buka Lowongan</a>")
        lines.append(f"📡 Sumber: {sumber}")

        text = "\n".join(lines)
        url = f"https://api.telegram.org/bot{self.bot_token}/sendMessage"
        payload = {
            "chat_id": target_chat,
            "text": text,
            "parse_mode": "HTML",
            "disable_web_page_preview": True,
        }

        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post(url, json=payload)
                resp.raise_for_status()
            return True
        except Exception as exc:
            logger.error("Gagal kirim Telegram ke %s: %s", target_chat, exc)
            return False

    async def flush_morning_digest(self) -> None:
        logger.info("Morning digest check selesai.")