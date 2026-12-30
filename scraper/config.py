# scraper/config.py
import os
from pydantic_settings import BaseSettings


class ScraperSettings(BaseSettings):
    USER_AGENT: str = "KesempatanKitaBot/1.0 (+https://kesempatankita.id/bot; support@kesempatankita.id)"
    REQUEST_DELAY_SECONDS: float = 1.0  # Throttling antar request
    REQUEST_TIMEOUT: int = 10           # Timeout dalam detik

    # Ingestion API Backend Target
    API_INGEST_URL: str = os.getenv(
        "API_INGEST_URL", "http://localhost:5000/api/v1/opportunities/ingest"
    )
    API_INTERNAL_SECRET: str = os.getenv("API_INTERNAL_SECRET", "")

    # Domain Resmi Terpercaya (Otomatis mendapatkan status VERIFIED)
    TRUSTED_OFFICIAL_DOMAINS: list[str] = [
        "kemdikbud.go.id",
        "kemendikdasmen.go.id",
        "kemenkeu.go.id",
        "lpdp.kemenkeu.go.id",
        "kampusmerdeka.kemdikbud.go.id",
        "puspresnas.kemdikbud.go.id",
        "pusatprestasinasional.kemendikdasmen.go.id",
        "belmawa.kemdikbud.go.id",
        "beasiswaunggulan.kemendikdasmen.go.id",
        "kemdiktisaintek.go.id",
        "lldikti8.kemdiktisaintek.go.id",
        "simbelmawa.kemdiktisaintek.go.id",
        "sps.columbia.edu",
        "columbia.edu",
        "gotocompany.com",
        "careers.go-to.com",
        "djarumbeasiswaplus.org",
        "magentaku.id",
        "telkom.co.id",
        "komdigi.go.id",
        "kominfo.go.id",
        "digitalent.kominfo.go.id",
        "bankmandiri.co.id",
        "kip-kuliah.kemdiktisaintek.go.id",
        "kip-kuliah.kemdikbud.go.id",
        "ayomagangvokasi.id",
        "mitrasdudi.kemdikbud.go.id",
        "kemnaker.go.id",
        "karir.bca.co.id",
        "careers.tiket.com",
        "tiket.com",
        "careers.telkom.co.id",
        "careers.shopee.co.id",
        "traveloka.com",
        "bi.go.id",
    ]


settings = ScraperSettings()