# scraper/sanitizer.py
import re
import hashlib
from typing import List, Optional, Tuple
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse
from bs4 import BeautifulSoup
from config import settings

TRACKING_PARAMS_EXACT = {
    "gclid", "gbraid", "wbraid", "fbclid", "msclkid", "yclid",
    "gad_source", "gad_campaignid", "mc_cid", "mc_eid", "agency_id",
}

SHORTENER_DOMAINS = {
    "bit.ly", "tinyurl.com", "s.id", "cutt.ly", "rb.gy", "is.gd",
    "linktr.ee", "goo.gl", "shorturl.at", "rebrand.ly", "tiny.cc", "ow.ly",
}

DIRECT_CHAT_DOMAINS = {
    "wa.me", "api.whatsapp.com", "chat.whatsapp.com", "t.me", "telegram.me",
}

# Pola berisiko tinggi pada semua kategori
HIGH_RISK_PATTERNS = [
    (r"\buang\s+jaminan\b", "Meminta uang jaminan"),
    (r"\bdeposit\b", "Meminta deposit"),
    (r"\bfee\s+admin\b|\bbiaya\s+admin(?:istrasi)?\b", "Meminta biaya admin"),
    (r"\bnomor\s+rekening\b|\brekening\s+pribadi\b|\btransfer\s+ke\b", "Meminta transfer ke rekening"),
    (r"\btanpa\s+seleksi\s+langsung\s+diterima\b", "Klaim tidak wajar (tanpa seleksi langsung diterima)"),
    (r"\bchat\s+whatsapp\s+untuk\s+(?:bayar|transfer)\b", "Mengarahkan pembayaran lewat WhatsApp"),
    (r"\bkirim\s+ktp\s+(?:lewat|via)\s+whatsapp\b", "Meminta dokumen sensitif via WhatsApp"),
    (r"\bgaji\s+jutaan\s+tanpa\s+pengalaman\b|\bkerja\s+santai\s+dari\s+rumah\b", "Klaim lowongan tidak realistis / clickbait"),
    (r"\bbiaya\s+(?:seragam|training|materai|akomodasi)\b", "Meminta biaya seragam/training dari pelamar"),
    (r"\bkomisi\s+per\s+rekrut\b|\bajak\s+teman\s+dapat\s+komisi\b", "Indikasi skema rekrutmen berjenjang (MLM)"),
]

# Pola biaya pendaftaran: FLAGGED_FISHY untuk magang/beasiswa/MBKM, PENDING_REVIEW untuk lomba/kompetisi
REG_FEE_PATTERNS = [
    (r"\bbiaya\s+pendaftaran\b|\bbayar\s+formulir\b|\bbiaya\s+sertifikat\s+wajib\b", "Menyebut biaya pendaftaran/formulir"),
]

NEGATION_REGEX = re.compile(r"\b(gratis|tanpa|bebas|tidak\s+ada|tidak\s+dipungut|nihil|free)\b")


def sanitize_html(raw_html: str) -> str:
    """Membersihkan HTML dari XSS, script, iframe, dan atribut berbahaya."""
    if not raw_html:
        return ""

    soup = BeautifulSoup(raw_html, "html.parser")
    for tag in soup(["script", "style", "iframe", "object", "embed", "svg", "form"]):
        tag.decompose()

    for tag in soup.find_all(True):
        tag.attrs = {
            attr: val
            for attr, val in tag.attrs.items()
            if not attr.startswith("on")
            and not (isinstance(val, str) and "javascript:" in val.lower())
        }

    text = soup.get_text(separator="\n")
    return re.sub(r"\n\s*\n", "\n\n", text).strip()


def compute_content_hash(title: str, organizer: str, deadline_iso: str) -> str:
    """Catatan: pipeline utama di scraper.py memakai generate_content_hash(title, organizer) agar identik dengan seed.ts."""
    normalized = f"{title.lower().strip()}_{organizer.lower().strip()}_{deadline_iso.strip()}"
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


def clean_official_url(url: str) -> str:
    """Menghapus parameter tracking iklan/analytics tanpa mengubah path utama."""
    if not url:
        return ""
    raw = url.strip()
    parsed = urlparse(raw)
    if not parsed.query:
        return raw

    filtered_pairs = [
        (k, v)
        for k, v in parse_qsl(parsed.query, keep_blank_values=False)
        if not k.lower().startswith("utm_") and k.lower() not in TRACKING_PARAMS_EXACT
    ]
    return urlunparse(parsed._replace(query=urlencode(filtered_pairs, doseq=True)))


def extract_domain(url: str) -> str:
    """Ekstraksi domain utama dari URL sumber (aman dari pola user@host)."""
    parsed = urlparse(url.strip())
    host = parsed.netloc.lower().split("@")[-1].split(":")[0]
    if host.startswith("www."):
        host = host[4:]
    return host


def is_official_verified_source(url: str) -> bool:
    """Validasi domain resmi: .go.id, .ac.id, .edu, atau allowlist config."""
    domain = extract_domain(url)
    if not domain:
        return False

    if domain.endswith(".go.id") or domain.endswith(".ac.id") or domain.endswith(".edu"):
        return True

    for trusted in settings.TRUSTED_OFFICIAL_DOMAINS:
        if domain == trusted or domain.endswith("." + trusted):
            return True

    return False


def _match_phrase_without_negation(text: str, patterns: List[Tuple[str, str]]) -> Optional[str]:
    lowered = text.lower()
    for pattern, label in patterns:
        for match in re.finditer(pattern, lowered):
            prefix = lowered[max(0, match.start() - 25):match.start()]
            if NEGATION_REGEX.search(prefix):
                continue
            return label
    return None


def _check_url_red_flag(url: str) -> Optional[str]:
    parsed = urlparse(url.strip())
    domain = extract_domain(url)

    if parsed.scheme not in ("http", "https") or not domain:
        return "Tautan tidak valid atau bukan HTTP/HTTPS."

    if parsed.username or parsed.password:
        return "Tautan memuat kredensial (@) yang rawan menyamarkan domain asli."

    if domain in SHORTENER_DOMAINS:
        return "Tautan memakai URL shortener yang menyembunyikan domain resmi."

    if domain in DIRECT_CHAT_DOMAINS:
        return "Tautan mengarah langsung ke chat pribadi, bukan portal resmi."

    return None


def assess_trust_status(
    title: str,
    description: str,
    requirements: List[str],
    source_url: str,
    official_apply_url: Optional[str] = None,
    category: str = "",
) -> Tuple[str, Optional[str], bool]:
    """
    Menilai tingkat kepercayaan peluang.
    Return: (trust_status, trust_reason, is_verified)
    """
    target_url = (official_apply_url or source_url or "").strip()

    for url_to_check in {u for u in (target_url, (source_url or "").strip()) if u}:
        red_flag = _check_url_red_flag(url_to_check)
        if red_flag:
            return "FLAGGED_FISHY", red_flag, False

    if not target_url:
        return "FLAGGED_FISHY", "Tautan lamaran tidak tersedia.", False

    combined_text = " ".join([title, description, " ".join(requirements or [])])

    high_risk_reason = _match_phrase_without_negation(combined_text, HIGH_RISK_PATTERNS)
    if high_risk_reason:
        return "FLAGGED_FISHY", high_risk_reason, False

    fee_reason = _match_phrase_without_negation(combined_text, REG_FEE_PATTERNS)
    if fee_reason:
        if category.upper() in ("LOMBA", "KOMPETISI"):
            return "PENDING_REVIEW", f"{fee_reason} — perlu verifikasi wajar oleh admin.", False
        return "FLAGGED_FISHY", fee_reason, False

    if is_official_verified_source(target_url):
        if urlparse(target_url).scheme != "https":
            return "PENDING_REVIEW", "Domain resmi terdeteksi, tetapi tautan belum memakai HTTPS.", False
        return "VERIFIED", None, True

    return "PENDING_REVIEW", "Domain belum terdaftar pada daftar resmi, perlu tinjauan admin.", False