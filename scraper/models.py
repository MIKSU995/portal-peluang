# scraper/models.py
from datetime import datetime, timezone
from typing import List, Optional, Literal
from pydantic import BaseModel, Field, HttpUrl, field_validator

CategoryType = Literal["MAGANG", "BEASISWA", "LOMBA", "KOMPETISI", "MBKM"]
TrustStatusType = Literal["VERIFIED", "PENDING_REVIEW", "FLAGGED_FISHY"]


class ScrapedOpportunity(BaseModel):
    title: str = Field(..., min_length=5, max_length=255)
    organizer: str = Field(..., min_length=2, max_length=191)
    category: CategoryType
    description: str = Field(..., min_length=20)
    requirements: List[str] = Field(default_factory=list)
    location: str = Field(default="Remote / Seluruh Indonesia")
    stipend_or_prize: Optional[str] = None
    source_url: HttpUrl
    official_apply_url: Optional[HttpUrl] = None
    source_domain: str
    content_hash: str
    deadline: datetime
    target_education: str = Field(default="ALL", max_length=50)  # ALL, SMA, SMK, KULIAH, SMA,SMK
    is_verified: bool = False
    trust_status: TrustStatusType = "PENDING_REVIEW"
    trust_reason: Optional[str] = None
    majors: List[str] = Field(default_factory=lambda: ["Semua Jurusan (Multi-disiplin)"])

    @field_validator("title", "organizer", "description", mode="before")
    @classmethod
    def clean_text_whitespace(cls, v: str) -> str:
        if isinstance(v, str):
            return " ".join(v.split())
        return v

    @field_validator("deadline")
    @classmethod
    def ensure_future_deadline(cls, v: datetime) -> datetime:
        now_utc = datetime.now(timezone.utc)
        v_utc = v.replace(tzinfo=timezone.utc) if v.tzinfo is None else v.astimezone(timezone.utc)
        if v_utc < now_utc:
            raise ValueError(f"Tenggat waktu sudah lewat: {v}")
        return v_utc