# scraper/scraper.py
import time
import logging
import hashlib
from datetime import datetime, timezone
from urllib.robotparser import RobotFileParser
import httpx
from bs4 import BeautifulSoup
from config import settings
from models import ScrapedOpportunity
from sanitizer import (
    sanitize_html,
    extract_domain,
    clean_official_url,
    assess_trust_status,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("KesempatanKitaScraper")


def generate_content_hash(title: str, organizer: str) -> str:
    """Hash deterministik SHA-256 dari title + organizer (identik dengan backend seed.ts)."""
    normalized = f"{title.strip().lower()}|{organizer.strip().lower()}"
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


def normalize_deadline_utc(dt: datetime) -> datetime:
    """Pastikan deadline selalu disimpan sebagai 00:00:00 UTC tanpa geser zona waktu WIB."""
    return datetime(dt.year, dt.month, dt.day, 0, 0, 0, tzinfo=timezone.utc)


# Daftar Sumber Resmi Terpercaya dengan Jadwal Pendaftaran Aktif & Panjang (2027)
OFFICIAL_SOURCES = [
    {
        "title": "Informasi Beasiswa & Studi Luar Negeri — Columbia University SPS 2027",
        "organizer": "Columbia University School of Professional Studies",
        "category": "BEASISWA",
        "target_education": "KULIAH",
        "fallback_desc": "Ruang informasi peluang beasiswa dan program pascasarjana internasional di Columbia University School of Professional Studies. Ditujukan bagi mahasiswa tingkat akhir maupun lulusan yang mempersiapkan studi lanjut ke luar negeri.",
        "requirements": [
            "Lulusan S1/D4 atau mahasiswa tingkat akhir dengan transkrip akademik baik",
            "Memiliki sertifikat kemampuan bahasa Inggris (TOEFL/IELTS) yang masih berlaku",
            "Melampirkan esai tujuan studi, CV, dan surat rekomendasi akademik",
        ],
        "location": "Luar Negeri (New York, USA)",
        "stipend_or_prize": "Bantuan Biaya Studi & Beasiswa Internasional",
        "source_url": "https://sps.columbia.edu/landing/sps-brand",
        "deadline": datetime(2027, 2, 28),
        "majors": ["Semua Jurusan (Multi-disiplin)"],
    },
    {
        "title": "Informasi Program Kreativitas Mahasiswa (PKM) & Menuju PIMNAS 2027",
        "organizer": "SIMBELMAWA Kemdiktisaintek RI",
        "category": "LOMBA",
        "target_education": "KULIAH",
        "fallback_desc": "Ruang informasi ajang pendanaan dan kompetisi proposal kreativitas ilmiah mahasiswa tingkat nasional (PKM) menuju PIMNAS. Informasi resmi dan pengajuan proposal mengacu pada portal SIMBELMAWA Kemdiktisaintek.",
        "requirements": [
            "Mahasiswa aktif D3/D4/S1 terdaftar di PDDikti",
            "Tim beranggotakan 3–5 mahasiswa dengan 1 dosen pendamping",
            "Proposal disahkan oleh pimpinan bidang kemahasiswaan perguruan tinggi",
        ],
        "location": "Nasional (Kampus & PIMNAS)",
        "stipend_or_prize": "Hibah Pendanaan Riset & Tiket PIMNAS",
        "source_url": "https://simbelmawa.kemdiktisaintek.go.id/portal/",
        "deadline": datetime(2027, 3, 15),
        "majors": ["Semua Jurusan (Multi-disiplin)"],
    },
    {
        "title": "MAGENTA BUMN 2027 — Magang Generasi Bertalenta",
        "organizer": "Kementerian BUMN & FHCI",
        "category": "MAGANG",
        "target_education": "KULIAH",
        "fallback_desc": "Portal magang terpadu di berbagai perusahaan BUMN Indonesia untuk mahasiswa aktif dan fresh graduate guna merasakan pengalaman kerja nyata di ekosistem BUMN.",
        "requirements": [
            "Mahasiswa aktif D3/D4/S1 atau fresh graduate sesuai formasi BUMN",
            "Melampirkan CV, transkrip nilai terbaru, dan surat pengantar kampus",
            "Berkomitmen mengikuti program magang hingga selesai",
        ],
        "location": "Seluruh Indonesia (On-site / Hybrid)",
        "stipend_or_prize": "Sertifikat Resmi BUMN + Uang Saku",
        "source_url": "https://magentaku.id/",
        "deadline": datetime(2027, 4, 30),
        "majors": ["Semua Jurusan (Multi-disiplin)"],
    },
    {
        "title": "Informasi Program Merdeka Belajar Kampus Merdeka (MBKM) 2027",
        "organizer": "Kemdiktisaintek — Portal Informasi MBKM (LLDIKTI VIII)",
        "category": "MBKM",
        "target_education": "KULIAH",
        "fallback_desc": "Portal informasi resmi program Merdeka Belajar Kampus Merdeka (MBKM) Kemdiktisaintek, mencakup panduan Magang dan Studi Independen serta mekanisme pengakuan SKS bagi mahasiswa aktif.",
        "requirements": [
            "Mahasiswa aktif D2/D3/D4/S1 terdaftar di perguruan tinggi di bawah Kemdiktisaintek",
            "Memenuhi ketentuan semester minimal sesuai program pilihan",
            "Mendapat persetujuan dan surat rekomendasi dari perguruan tinggi asal",
        ],
        "location": "Nasional (Remote / On-site)",
        "stipend_or_prize": "Konversi hingga 20 SKS + Pengalaman Industri",
        "source_url": "https://lldikti8.kemdiktisaintek.go.id/mbkm/",
        "deadline": datetime(2027, 5, 20),
        "majors": ["Semua Jurusan (Multi-disiplin)"],
    },
    {
        "title": "Djarum Beasiswa Plus Angkatan 2027/2028",
        "organizer": "Djarum Foundation",
        "category": "BEASISWA",
        "target_education": "KULIAH",
        "fallback_desc": "Program beasiswa prestasi bagi mahasiswa S1/D4 semester 4 di PTN/PTS mitra, lengkap dengan pelatihan soft skills Nation Building, Character Building, dan Leadership.",
        "requirements": [
            "Mahasiswa aktif S1/D4 semester 4 di perguruan tinggi mitra",
            "IPK minimum 3.00–3.20 pada semester 3",
            "Aktif berorganisasi atau kepanitiaan di dalam maupun luar kampus",
        ],
        "location": "Seluruh Indonesia",
        "stipend_or_prize": "Rp 1.000.000 / bulan + Leadership Training",
        "source_url": "https://djarumbeasiswaplus.org/",
        "deadline": datetime(2027, 5, 31),
        "majors": ["Semua Jurusan (Multi-disiplin)"],
    },
    {
        "title": "Informasi GEMASTIK 2027 — Pagelaran Mahasiswa Nasional TIK",
        "organizer": "Pusat Prestasi Nasional (Kemendikdasmen RI)",
        "category": "LOMBA",
        "target_education": "KULIAH",
        "fallback_desc": "Ruang informasi kompetisi TIK antar mahasiswa se-Indonesia (Pemrograman, Cyber Security, Data Mining, UX Design, IoT, dan Perangkat Lunak). Informasi resmi dikelola oleh Pusat Prestasi Nasional.",
        "requirements": [
            "Mahasiswa aktif D3/D4/S1 terdaftar resmi di PDDikti",
            "1 Tim terdiri dari 3 mahasiswa dari perguruan tinggi yang sama",
            "Didampingi 1 dosen pembimbing resmi dari kampus asal",
        ],
        "location": "Daring & Final Luring Kampus Mitra",
        "stipend_or_prize": "Medali Nasional Puspresnas & Dana Pembinaan",
        "source_url": "http://pusatprestasinasional.kemendikdasmen.go.id/",
        "deadline": datetime(2027, 6, 30),
        "majors": ["Teknik Informatika / Ilmu Komputer", "Sistem Informasi"],
    },
    {
        "title": "Beasiswa Unggulan Masyarakat Berprestasi 2027",
        "organizer": "Kementerian Pendidikan Dasar dan Menengah RI",
        "category": "BEASISWA",
        "target_education": "KULIAH",
        "fallback_desc": "Beasiswa pemerintah bagi mahasiswa berprestasi akademik maupun non-akademik tingkat nasional/internasional untuk jenjang S1, S2, dan S3.",
        "requirements": [
            "Mahasiswa baru atau mahasiswa on-going maksimal semester 3",
            "Memiliki sertifikat prestasi tingkat nasional atau internasional",
            "IPK minimal 3.25 untuk mahasiswa on-going",
        ],
        "location": "Seluruh Indonesia",
        "stipend_or_prize": "Biaya Pendidikan Penuh + Biaya Hidup",
        "source_url": "https://beasiswaunggulan.kemendikdasmen.go.id/",
        "deadline": datetime(2027, 8, 15),
        "majors": ["Semua Jurusan (Multi-disiplin)"],
    },
    {
        "title": "Informasi Digital Talent Scholarship (FGA) 2027",
        "organizer": "Kementerian Komunikasi dan Digital RI (Komdigi)",
        "category": "MBKM",
        "target_education": "KULIAH",
        "fallback_desc": "Ruang informasi program pengembangan talenta digital nasional (Cloud Computing, AI, Cyber Security, Data Science) dari Kementerian Komunikasi dan Digital RI. Pantau pengumuman resmi pada portal Komdigi.",
        "requirements": [
            "Warga Negara Indonesia, mahasiswa tingkat akhir atau fresh graduate",
            "Memiliki perangkat komputer dan koneksi internet memadai",
            "Lolos seleksi substansi dasar sesuai akademi pilihan",
        ],
        "location": "Online / Seluruh Indonesia",
        "stipend_or_prize": "Pelatihan Intensif & Sertifikasi Global Gratis",
        "source_url": "https://www.komdigi.go.id/",
        "deadline": datetime(2027, 4, 15),
        "majors": ["Teknik Informatika / Ilmu Komputer", "Sistem Informasi"],
    },
    {
        "title": "Peluang Magang & Karir Mahasiswa GoTo Group 2027",
        "organizer": "GoTo Group (Gojek, Tokopedia & GoTo Financial)",
        "category": "MAGANG",
        "target_education": "KULIAH",
        "fallback_desc": "Ruang informasi peluang magang dan pengembangan talenta muda di ekosistem GoTo Group untuk mahasiswa bidang Engineering, Product, Data, dan Bisnis.",
        "requirements": [
            "Mahasiswa aktif S1/D4 Ilmu Komputer, Teknik Informatika, Bisnis, atau setara",
            "Memiliki minat dan dasar kuat di bidang teknologi atau produk digital",
            "Tersedia untuk mengikuti program sesuai jadwal yang dibuka di portal resmi GoTo",
        ],
        "location": "Jakarta Selatan (Hybrid)",
        "stipend_or_prize": "Uang Saku Kompetitif + Pengalaman Industri",
        "source_url": "https://www.gotocompany.com/careers",
        "deadline": datetime(2027, 3, 31),
        "majors": ["Teknik Informatika / Ilmu Komputer", "Sistem Informasi"],
    },
    # --- SUMBER RESMI KHUSUS SMA / MA & SMK ---
    {
        "title": "Olimpiade Sains Nasional (OSN) & O2SN Jenjang SMA/MA 2027",
        "organizer": "Pusat Prestasi Nasional (Kemendikdasmen RI)",
        "category": "LOMBA",
        "target_education": "SMA",
        "fallback_desc": "Ruang informasi kompetisi sains dan talenta nasional jenjang SMA/MA tingkat kabupaten, provinsi, hingga nasional yang diselenggarakan resmi oleh Pusat Prestasi Nasional.",
        "requirements": [
            "Siswa aktif SMA/MA terdaftar di Dapodik/EMIS",
            "Mengikuti seleksi berjenjang dari tingkat sekolah, kabupaten/kota, hingga nasional",
            "Mendapat surat rekomendasi resmi dari kepala sekolah asal",
        ],
        "location": "Nasional (Seleksi Berjenjang)",
        "stipend_or_prize": "Medali Nasional Puspresnas & Pembinaan Talenta",
        "source_url": "https://pusatprestasinasional.kemendikdasmen.go.id/",
        "deadline": datetime(2027, 4, 30),
        "majors": ["SMA - MIPA / IPA", "SMA - IPS / Sosial", "SMA - Umum / Kurikulum Merdeka"],
    },
    {
        "title": "Lomba Kompetensi Siswa (LKS) SMK Tingkat Nasional 2027",
        "organizer": "Pusat Prestasi Nasional (Kemendikdasmen RI)",
        "category": "LOMBA",
        "target_education": "SMK",
        "fallback_desc": "Ajang kompetisi keahlian kejuruan tahunan resmi bagi siswa SMK se-Indonesia untuk menguji kompetensi teknis berstandar industri nasional dan internasional.",
        "requirements": [
            "Siswa aktif SMK terdaftar di Dapodik sesuai bidang lomba",
            "Lolos seleksi tingkat sekolah dan provinsi",
            "Didampingi guru pembimbing resmi dari SMK asal",
        ],
        "location": "Nasional (Luring & Praktik Industri)",
        "stipend_or_prize": "Medali LKS Nasional & Peluang Rekrutmen Industri",
        "source_url": "https://pusatprestasinasional.kemendikdasmen.go.id/",
        "deadline": datetime(2027, 5, 15),
        "majors": [
            "SMK - Teknik Komputer dan Jaringan (TKJ)",
            "SMK - Rekayasa Perangkat Lunak (RPL / PPLG)",
            "SMK - Desain Komunikasi Visual (DKV / Multimedia)",
            "SMK - Teknik Otomotif / TKR",
        ],
    },
    {
        "title": "Informasi KIP Kuliah Merdeka 2027 (Lulusan SMA/SMK/Sederajat)",
        "organizer": "Kemdiktisaintek RI",
        "category": "BEASISWA",
        "target_education": "SMA",
        "fallback_desc": "Portal informasi resmi Kartu Indonesia Pintar (KIP) Kuliah bagi siswa kelas 12 dan lulusan SMA/SMK/MA sederajat yang akan melanjutkan studi ke perguruan tinggi melalui SNBP, SNBT, atau jalur mandiri.",
        "requirements": [
            "Siswa SMA/SMK/MA lulusan tahun berjalan atau maksimal 2 tahun sebelumnya",
            "Memiliki NISN, NPSN, dan NIK yang valid di sistem Dapodik/Dukcapil",
            "Memenuhi kriteria ekonomi atau memiliki KIP/terdaftar DTKS",
        ],
        "location": "Seluruh Indonesia (PTN & PTS Terakreditasi)",
        "stipend_or_prize": "Bebas Biaya Kuliah + Bantuan Biaya Hidup Bulanan",
        "source_url": "https://kip-kuliah.kemdiktisaintek.go.id/",
        "deadline": datetime(2027, 6, 30),
        "majors": ["Semua Jurusan (Multi-disiplin)"],
    },
    {
        "title": "Portal Magang & PKL Industri Vokasi (Kemendikdasmen / Vokasi) 2027",
        "organizer": "Direktorat Jenderal Pendidikan Vokasi",
        "category": "MAGANG",
        "target_education": "SMK",
        "fallback_desc": "Ruang informasi program Praktik Kerja Lapangan (PKL) dan pemagangan industri terstruktur bagi siswa SMK melalui kemitraan Dunia Usaha dan Dunia Industri (DUDI).",
        "requirements": [
            "Siswa aktif SMK kelas XI atau XII sesuai program keahlian",
            "Mendapat surat pengantar PKL resmi dari pihak sekolah",
            "Mematuhi standar keselamatan kerja dan tata tertib mitra industri",
        ],
        "location": "Seluruh Indonesia (Mitra Industri)",
        "stipend_or_prize": "Sertifikat Kompetensi Industri & Pengalaman Kerja",
        "source_url": "https://ayomagangvokasi.id/",
        "deadline": datetime(2027, 7, 31),
        "majors": [
            "SMK - Teknik Komputer dan Jaringan (TKJ)",
            "SMK - Rekayasa Perangkat Lunak (RPL / PPLG)",
            "SMK - Akuntansi dan Keuangan Lembaga (AKL)",
            "SMK - Manajemen Perkantoran (OTKP / MPLB)",
        ],
    },
    {
        "title": "Pemagangan Dalam Negeri & Sertifikasi Kerja Kemnaker 2027",
        "organizer": "Kementerian Ketenagakerjaan RI (Kemnaker)",
        "category": "MAGANG",
        "target_education": "SMK",
        "fallback_desc": "Informasi program pemagangan nasional resmi Kementerian Ketenagakerjaan bagi lulusan SMK/SMA dan pencari kerja muda guna meningkatkan kesiapan kerja di perusahaan mitra.",
        "requirements": [
            "Lulusan SMK/SMA atau pencari kerja usia produktif dengan akun SIAPkerja",
            "Memiliki KTP dan ijazah/surat keterangan lulus yang sah",
            "Bersedia mengikuti pembinaan dan evaluasi pemagangan hingga selesai",
        ],
        "location": "Nasional (Perusahaan Mitra Kemnaker)",
        "stipend_or_prize": "Uang Saku Pemagangan + Sertifikat Resmi",
        "source_url": "https://www.kemnaker.go.id/",
        "deadline": datetime(2027, 8, 31),
        "majors": ["Semua Jurusan (Multi-disiplin)"],
    },
    {
        "title": "Beasiswa Program Pendidikan BCA (PPBP & PPTI) Lulusan SMA/SMK 2027",
        "organizer": "PT Bank Central Asia Tbk (BCA)",
        "category": "BEASISWA",
        "target_education": "SMA",
        "fallback_desc": "Program beasiswa pendidikan penuh 2,5 tahun bagi lulusan SMA/SMK berprestasi di bidang Bisnis/Perbankan (PPBP) dan Teknik Informatika (PPTI) dengan peluang karir di BCA.",
        "requirements": [
            "Siswa kelas XII atau lulusan SMA/SMK berusia maksimal 19 tahun",
            "Nilai rata-rata rapor SMA/SMK memenuhi standar minimal seleksi",
            "Lolos seleksi administrasi, psikotes, dan wawancara resmi BCA",
        ],
        "location": "Sentul (BCA Learning Institute)",
        "stipend_or_prize": "Beasiswa Penuh + Uang Saku Bulanan + Asrama",
        "source_url": "https://karir.bca.co.id/beasiswa-bca",
        "deadline": datetime(2027, 9, 15),
        "majors": [
            "SMA - MIPA / IPA",
            "SMA - IPS / Sosial",
            "SMK - Rekayasa Perangkat Lunak (RPL / PPLG)",
            "SMK - Akuntansi dan Keuangan Lembaga (AKL)",
        ],
    },
    # --- PERUSAHAAN & KORPORAT RESMI YANG AKTIF MEMBUKA PENDAFTARAN ---
    {
        "title": "Peluang Magang & Early Career tiket.com 2027",
        "organizer": "PT Global Tiket Network (tiket.com)",
        "category": "MAGANG",
        "target_education": "KULIAH",
        "fallback_desc": "Program magang dan karir awal resmi di ekosistem teknologi tiket.com untuk mahasiswa tingkat akhir dan lulusan baru di bidang Engineering, Product, Data, Design, serta Business.",
        "requirements": [
            "Mahasiswa aktif S1/D4 atau fresh graduate dari jurusan terkait",
            "Memiliki portofolio proyek atau dasar kuat sesuai posisi yang dilamar",
            "Melamar langsung melalui portal karir resmi tiket.com",
        ],
        "location": "Jakarta (Hybrid)",
        "stipend_or_prize": "Uang Saku Kompetitif + Pengalaman Tech Industry",
        "source_url": "https://careers.tiket.com/",
        "deadline": datetime(2027, 6, 30),
        "majors": [
            "Teknik Informatika / Ilmu Komputer",
            "Sistem Informasi",
            "Desain Komunikasi Visual (DKV)",
            "Manajemen & Bisnis",
        ],
    },
    {
        "title": "Program Karir & Magang Telkom Indonesia (Digistar) 2027",
        "organizer": "PT Telkom Indonesia (Persero) Tbk",
        "category": "MAGANG",
        "target_education": "KULIAH",
        "fallback_desc": "Portal resmi rekrutmen dan pemagangan talenta digital Telkom Indonesia untuk mahasiswa dan lulusan baru di bidang Software Engineering, Cyber Security, Data Science, dan Digital Business.",
        "requirements": [
            "Mahasiswa aktif D3/D4/S1 atau fresh graduate sesuai kualifikasi formasi",
            "Memiliki minat kuat di bidang telekomunikasi dan teknologi digital",
            "Mengikuti seluruh tahapan seleksi resmi di portal Telkom Careers",
        ],
        "location": "Jakarta & Bandung (Hybrid / On-site)",
        "stipend_or_prize": "Sertifikat Resmi BUMN + Uang Saku",
        "source_url": "https://careers.telkom.co.id/",
        "deadline": datetime(2027, 7, 15),
        "majors": [
            "Teknik Informatika / Ilmu Komputer",
            "Sistem Informasi",
            "Teknik Elektro & Robotika",
            "Manajemen & Bisnis",
        ],
    },
    {
        "title": "Shopee Apprentice & Early Career Program Indonesia 2027",
        "organizer": "Shopee Indonesia (Sea Group)",
        "category": "MAGANG",
        "target_education": "KULIAH",
        "fallback_desc": "Kesempatan magang dan program karir awal resmi di Shopee Indonesia untuk mahasiswa dan lulusan baru bidang Engineering, Data Analytics, Operations, Marketing, dan Product.",
        "requirements": [
            "Mahasiswa aktif S1/D4 atau lulusan baru dengan kemampuan analitis baik",
            "Siap bekerja kolaboratif di lingkungan e-commerce & teknologi",
            "Pendaftaran dilakukan langsung pada portal resmi Shopee Careers",
        ],
        "location": "Jakarta Selatan",
        "stipend_or_prize": "Uang Saku Kompetitif + Mentoring Tim Shopee",
        "source_url": "https://careers.shopee.co.id/",
        "deadline": datetime(2027, 7, 31),
        "majors": [
            "Teknik Informatika / Ilmu Komputer",
            "Sistem Informasi",
            "Sains Data / Statistika",
            "Manajemen & Bisnis",
        ],
    },
    {
        "title": "Bank Mandiri Early Career & Internship Program 2027",
        "organizer": "PT Bank Mandiri (Persero) Tbk",
        "category": "MAGANG",
        "target_education": "KULIAH",
        "fallback_desc": "Portal karir resmi Bank Mandiri untuk program Officer Development Program (ODP), magang mahasiswa, dan posisi profesional di sektor perbankan serta teknologi finansial.",
        "requirements": [
            "Mahasiswa tingkat akhir atau lulusan S1/S2 dengan IPK sesuai ketentuan",
            "Memiliki integritas tinggi serta kemampuan komunikasi yang baik",
            "Pendaftaran hanya melalui situs resmi Bank Mandiri Karir",
        ],
        "location": "Jakarta & Seluruh Indonesia",
        "stipend_or_prize": "Uang Saku / Remunerasi Kompetitif + Sertifikat Resmi",
        "source_url": "https://www.bankmandiri.co.id/karir",
        "deadline": datetime(2027, 8, 31),
        "majors": [
            "Akuntansi & Keuangan",
            "Manajemen & Bisnis",
            "Teknik Informatika / Ilmu Komputer",
            "Sistem Informasi",
        ],
    },
    {
        "title": "Traveloka Early Careers & Tech Internship 2027",
        "organizer": "PT Trinusa Travelindo (Traveloka)",
        "category": "MAGANG",
        "target_education": "KULIAH",
        "fallback_desc": "Program magang dan karir awal resmi di Traveloka untuk talenta muda di bidang Software Engineering, Product Management, Data, dan Business.",
        "requirements": [
            "Mahasiswa aktif S1/D4 atau fresh graduate jurusan terkait",
            "Mampu berkomunikasi dalam bahasa Inggris secara profesional",
            "Melamar langsung melalui portal resmi Traveloka Careers",
        ],
        "location": "Tangerang / Jakarta (Hybrid)",
        "stipend_or_prize": "Uang Saku Kompetitif + Pengalaman Industri Travel-Tech",
        "source_url": "https://www.traveloka.com/en-id/careers",
        "deadline": datetime(2027, 8, 15),
        "majors": [
            "Teknik Informatika / Ilmu Komputer",
            "Sistem Informasi",
            "Desain Komunikasi Visual (DKV)",
            "Manajemen & Bisnis",
        ],
    },
    {
        "title": "Program Kampus Merdeka & Magang Bank Indonesia (BI) 2027",
        "organizer": "Bank Indonesia",
        "category": "MAGANG",
        "target_education": "KULIAH",
        "fallback_desc": "Ruang informasi resmi program magang dan rekrutmen PCPM Bank Indonesia bagi mahasiswa aktif dan lulusan berprestasi yang ingin berkontribusi di bank sentral.",
        "requirements": [
            "Mahasiswa aktif S1 atau lulusan S1/S2 sesuai program yang dibuka",
            "Memenuhi persyaratan IPK minimal dan rekam jejak akademik baik",
            "Mengikuti seleksi resmi melalui portal Bank Indonesia",
        ],
        "location": "Jakarta & Kantor Perwakilan BI",
        "stipend_or_prize": "Uang Saku Resmi + Pengalaman Kebanksentralan",
        "source_url": "https://www.bi.go.id/id/karier/Default.aspx",
        "deadline": datetime(2027, 9, 30),
        "majors": [
            "Ekonomi Pembangunan & Perpajakan",
            "Akuntansi & Keuangan",
            "Manajemen & Bisnis",
            "Hukum",
            "Teknik Informatika / Ilmu Komputer",
        ],
    },
]


class EthicalScraperPipeline:
    def __init__(self):
        self.client = httpx.Client(
            headers={"User-Agent": settings.USER_AGENT},
            timeout=settings.REQUEST_TIMEOUT,
            follow_redirects=True,
        )
        self.robot_parsers: dict[str, RobotFileParser] = {}

    def can_fetch(self, url: str) -> bool:
        """Pemeriksaan kepatuhan robots.txt target domain"""
        domain = extract_domain(url)
        robots_url = f"https://{domain}/robots.txt"

        if domain not in self.robot_parsers:
            rp = RobotFileParser()
            try:
                rp.set_url(robots_url)
                rp.read()
                self.robot_parsers[domain] = rp
            except Exception as e:
                logger.warning(f"Gagal membaca robots.txt dari {robots_url}: {e}. Melanjutkan dengan aturan sopan.")
                return True

        return self.robot_parsers[domain].can_fetch(settings.USER_AGENT, url)

    def try_upgrade_https(self, url: str) -> str:
        """Mencoba menaikkan tautan http:// ke https:// apabila server mendukung TLS."""
        if not url.startswith("http://"):
            return url
        https_url = "https://" + url[len("http://"):]
        try:
            resp = self.client.head(https_url, timeout=5.0)
            if resp.status_code < 400 or resp.status_code in (403, 405):
                return https_url
        except Exception:
            pass
        return url

    def check_link_health(self, url: str) -> tuple[bool, str | None]:
        """Memeriksa apakah tautan pendaftaran resmi masih aktif, dapat dijangkau, dan bukan halaman penutupan."""
        if not url:
            return False, "Tautan kosong."
        try:
            resp = self.client.get(url, timeout=8.0)
            if resp.status_code in (404, 410) or resp.status_code >= 500:
                return False, f"Tautan pendaftaran mengembalikan HTTP {resp.status_code} (tautan mati/bermasalah)."
            lowered = resp.text[:30000].lower()
            closed_markers = (
                "pendaftaran telah ditutup",
                "lowongan sudah ditutup",
                "recruitment is currently closed",
                "no open positions available",
            )
            for marker in closed_markers:
                if marker in lowered:
                    return False, f"Halaman resmi menandakan pendaftaran sedang ditutup ({marker})."
            return True, None
        except httpx.ConnectError:
            return False, "Domain tidak dapat dijangkau (gagal DNS / koneksi)."
        except Exception as err:
            logger.debug(f"Health check timeout for {url}: {err}")
            return True, None

    def parse_custom_html(self, domain: str, soup: BeautifulSoup) -> dict:
        """Parser HTML spesifik per domain target. Kembalikan dict berisi 'description' atau 'deadline' jika ditemukan."""
        extracted = {}

        if "simbelmawa.kemdiktisaintek.go.id" in domain:
            article = soup.select_one(".post-content, .entry-content, article p")
            if article:
                extracted["description"] = sanitize_html(article.get_text(" ", strip=True))

        elif "djarumbeasiswaplus.org" in domain:
            section = soup.select_one(".hero-description, .about-section p, main p")
            if section:
                extracted["description"] = sanitize_html(section.get_text(" ", strip=True))

        elif "gotocompany.com" in domain:
            intro = soup.select_one("[data-testid='hero-description'], main p")
            if intro:
                extracted["description"] = sanitize_html(intro.get_text(" ", strip=True))

        elif "magentaku.id" in domain:
            banner = soup.select_one(".banner-desc, .hero-subtitle, main p")
            if banner:
                extracted["description"] = sanitize_html(banner.get_text(" ", strip=True))

        return extracted

    def fetch_live_metadata(self, url: str) -> dict:
        """Mengambil meta description & konten HTML spesifik dari situs resmi jika tersedia"""
        if not self.can_fetch(url):
            logger.warning(f"Robots.txt melarang crawling pada URL: {url}")
            return {}

        time.sleep(settings.REQUEST_DELAY_SECONDS)
        try:
            response = self.client.get(url)
            if response.status_code >= 400:
                return {}

            soup = BeautifulSoup(response.text, "html.parser")
            domain = extract_domain(url)

            # 1. Coba parser spesifik per situs target
            custom_data = self.parse_custom_html(domain, soup)
            if custom_data.get("description") and len(custom_data["description"]) > 45:
                return custom_data

            # 2. Fallback ke meta description / og:description
            meta_desc = soup.find("meta", attrs={"name": "description"}) or soup.find("meta", attrs={"property": "og:description"})
            if meta_desc and meta_desc.get("content"):
                return {"description": sanitize_html(meta_desc.get("content"))}
            return {}
        except Exception as err:
            logger.info(f"Info fetch {url}: {err} (menggunakan deskripsi terkurasi)")
            return {}

    def report_scraper_log(self, status: str, inserted: int, skipped: int, message: str):
        """Kirim riwayat eksekusi scraper ke backend untuk ditampilkan di Panel Admin."""
        try:
            log_url = settings.API_INGEST_URL.rsplit("/", 1)[0] + "/scraper-log"
            self.client.post(
                log_url,
                json={
                    "status": status,
                    "insertedCount": inserted,
                    "duplicateCount": skipped,
                    "message": message,
                },
                headers={"X-Internal-Secret": settings.API_INTERNAL_SECRET},
            )
        except Exception as e:
            logger.debug(f"Lewati pengiriman ScraperLog (endpoint belum aktif): {e}")

    def process_and_ingest(self):
        """Pipeline utama: Clean URL -> Live Verify -> Link Health -> Sanitize -> Trust Check -> Deduplication -> Ingest"""
        logger.info(f"Memulai scraping dari {len(OFFICIAL_SOURCES)} sumber resmi terpercaya...")

        ingested_count = 0
        skipped_count = 0
        flagged_count = 0
        broken_links_count = 0
        error_count = 0
        now_utc = datetime.now(timezone.utc)

        for raw in OFFICIAL_SOURCES:
            try:
                deadline_utc = normalize_deadline_utc(raw["deadline"])

                # Hanya proses peluang yang batas pendaftarannya masih aktif
                if deadline_utc <= now_utc:
                    continue

                cleaned_source_url = self.try_upgrade_https(clean_official_url(raw["source_url"]))
                cleaned_apply_url = self.try_upgrade_https(
                    clean_official_url(raw.get("official_apply_url") or cleaned_source_url)
                )
                domain = extract_domain(cleaned_apply_url)

                live_data = self.fetch_live_metadata(cleaned_source_url)
                live_meta = live_data.get("description", "")
                description = live_meta if len(live_meta) > 45 else raw["fallback_desc"]
                clean_description = sanitize_html(description)

                trust_status, trust_reason, is_verified = assess_trust_status(
                    title=raw["title"],
                    description=clean_description,
                    requirements=raw["requirements"],
                    source_url=cleaned_source_url,
                    official_apply_url=cleaned_apply_url,
                    category=raw["category"],
                )

                link_healthy, broken_reason = self.check_link_health(cleaned_apply_url)
                if not link_healthy:
                    broken_links_count += 1
                    trust_status = "PENDING_REVIEW"
                    trust_reason = broken_reason
                    is_verified = False
                    logger.warning(f"🔗 Link bermasalah ({broken_reason}): {raw['title']}")

                if trust_status == "FLAGGED_FISHY":
                    flagged_count += 1
                    logger.warning(f"🚩 Ditandai mencurigakan ({trust_reason}): {raw['title']}")

                # Gunakan hash deterministik (identik dengan seed.ts)
                content_hash = generate_content_hash(raw["title"], raw["organizer"])

                item = ScrapedOpportunity(
                    title=raw["title"],
                    organizer=raw["organizer"],
                    category=raw["category"],
                    description=clean_description,
                    requirements=raw["requirements"],
                    location=raw.get("location", "Nasional"),
                    stipend_or_prize=raw.get("stipend_or_prize"),
                    source_url=cleaned_source_url,
                    official_apply_url=cleaned_apply_url,
                    source_domain=domain,
                    content_hash=content_hash,
                    deadline=deadline_utc,
                    target_education=raw.get("target_education", "KULIAH"),
                    is_verified=is_verified,
                    trust_status=trust_status,
                    trust_reason=trust_reason,
                    majors=raw.get("majors", ["Semua Jurusan (Multi-disiplin)"]),
                )

                payload = item.model_dump(mode="json")
                response = self.client.post(
                    settings.API_INGEST_URL,
                    json=payload,
                    headers={"X-Internal-Secret": settings.API_INTERNAL_SECRET},
                )

                if response.status_code in (200, 201):
                    action_label = "Diperbarui" if response.status_code == 200 else "Berhasil mengimpor"
                    logger.info(f"✅ {action_label} [{item.trust_status}]: {item.title}")
                    ingested_count += 1
                elif response.status_code == 409:
                    logger.info(f"⏭️ Duplikasi terdeteksi (Dilewati): {item.title} [Hash: {content_hash[:8]}...]")
                    skipped_count += 1
                else:
                    logger.warning(f"⚠️ Gagal menyimpan [{response.status_code}]: {response.text}")
                    error_count += 1

            except Exception as e:
                logger.error(f"❌ Kesalahan pemrosesan item: {e}")
                error_count += 1

        summary = (
            f"Masuk: {ingested_count}, Duplikat Dilewati: {skipped_count}, "
            f"Flagged: {flagged_count}, Link Bermasalah: {broken_links_count}"
        )
        logger.info(f"🏁 Pipeline Scraper Selesai. {summary}")
        self.report_scraper_log(
            status="SUCCESS" if error_count == 0 else "FAILED",
            inserted=ingested_count,
            skipped=skipped_count,
            message=summary,
        )


if __name__ == "__main__":
    pipeline = EthicalScraperPipeline()
    pipeline.process_and_ingest()