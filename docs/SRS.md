# Software Requirement Specification (SRS) — KesempatanKita

**Versi Dokumen:** 2.0 (Tersinkronisasi dengan Production `main`)  
**Platform:** KesempatanKita (`portal-peluang`)  
**Target Pengguna:** Pelajar SMA/MA, Siswa SMK, Mahasiswa (D2/D3/D4/S1/Pascasarjana), serta Administrator Kurasi.

---

## 1. Pendahuluan

### 1.1 Tujuan Sistem
**KesempatanKita** adalah portal informasi karir, beasiswa, kompetisi, dan program MBKM yang terkurasi dari sumber resmi penyelenggara (instansi pemerintah, universitas, BUMN, dan perusahaan teknologi). Sistem memastikan seluruh peluang yang tampil ke publik bebas dari tautan mencurigakan (*anti-fishy*), memiliki informasi persyaratan lengkap, dan menyediakan tautan pendaftaran resmi (`officialApplyUrl`).

### 1.2 Ruang Lingkup
1. **Frontend Web (`frontend/`)**: Next.js 14 App Router, Tailwind CSS, tema gelap minimalis (`#0C0D12` / `#11131A` / `#161922`, aksen `amber-400`), dideploy di Vercel (`portal-peluang.vercel.app`).
2. **Backend REST API (`backend/`)**: Express + TypeScript + Prisma ORM 5.22.0, dideploy di Vercel (`portal-peluang-api.vercel.app`), terhubung ke **TiDB Cloud** (MySQL compatible).
3. **Ethical Hourly Scraper (`scraper/`)**: Python + `httpx` + `BeautifulSoup4` yang berjalan otomatis **setiap 1 jam sekali** via GitHub Actions (`.github/workflows/daily-scraper.yml`, `cron: "0 * * * *"`).

---

## 2. Arsitektur & Model Data (`backend/prisma/schema.prisma`)

### 2.1 Enum Utama
- `Role`: `STUDENT`, `ADMIN`
- `EducationLevel`: `ALL`, `SMA`, `SMK`, `KULIAH`
- `TrustStatus`: `VERIFIED`, `PENDING_REVIEW`, `FLAGGED_FISHY`
- `ReminderType`: `OPPORTUNITY`, `ASSIGNMENT`, `OTHER`
- `OpportunityCategory`: `MAGANG`, `BEASISWA`, `LOMBA`, `KOMPETISI`, `MBKM`
- `OpportunityStatus`: `OPEN`, `CLOSING_SOON`, `CLOSED`

### 2.2 Entitas Inti
- **User**: `id`, `name`, `email`, `passwordHash`, `role` (registrasi publik dikunci ke `STUDENT`), `educationLevel`, `majorId`, `university`, `avatarUrl`.
- **Major**: 41 master jurusan (`ALL`: 1, `SMA`: 4, `SMK`: 11, `KULIAH`: 25).
- **Opportunity**: `title`, `slug`, `organizer`, `category`, `description`, `requirements`, `location`, `stipendOrPrize`, `deadline`, `sourceUrl`, `officialApplyUrl`, `targetEducation`, `trustStatus`, `trustReason`, `isVerified`, `isArchived`, `contentHash` (SHA-256 unik).
- **DeadlineReminder**: `userId`, `title`, `type`, `courseName` (khusus `ASSIGNMENT`), `dueAt`, `remindBeforeHours`, `notes`, `isCompleted`, `isNotified`, `opportunityId`.
- **Bookmark**, **UserApplication**, **TeamPost**, **Notification**, **ScraperLog**.

---

## 3. Kebutuhan Fungsional (Functional Requirements)

### FR-01 — Autentikasi & Profil Akademik
- **FR-01.1**: Pengguna dapat mendaftar (`POST /api/v1/auth/register`) dengan memilih jenjang (`SMA`, `SMK`, `KULIAH`) dan asal sekolah/universitas; role publik selalu ditetapkan `STUDENT`.
- **FR-01.2**: Pengguna login (`POST /api/v1/auth/login`) dan menerima JWT Bearer token yang disimpan di `kesempatankita_token`.
- **FR-01.3**: Pengguna mengelola profil di `/profil` (`GET /api/v1/auth/me`, `PUT /api/v1/auth/profile`), meliputi foto (`avatarUrl`), jenjang pendidikan (`educationLevel`), sekolah/universitas, dan jurusan dinamis sesuai jenjang.

### FR-02 — Direktori Peluang & Rekomendasi Terkurasi
- **FR-02.1**: Endpoint publik `GET /api/v1/opportunities` mendukung filter `search`, `category`, `level` (`ALL`/`SMA`/`SMK`/`KULIAH`), `majorId`, `trustStatus`, `sort`, dan `includeExpired`. Data berstatus `FLAGGED_FISHY` **wajib disembunyikan** dari endpoint publik.
- **FR-02.2**: Katalog `/peluang` menyediakan pencarian cepat, tab kategori, panel filter lanjutan (Jenjang, Jurusan dinamis `/majors?level=...`, Urutkan, Sumber Resmi), dan tampilan Split-View.
- **FR-02.3**: Halaman detail khusus `/peluang/[slug]` (`GET /api/v1/opportunities/:slug`) menampilkan penyelenggara, lokasi, benefit, persyaratan lengkap, status verifikasi (`trustStatus`), jenjang sasaran (`targetEducation`), tombol bagikan WhatsApp/salin link, serta tombol **"Daftar di Situs Resmi"** yang mengarah ke `officialApplyUrl || sourceUrl` disertai label domain resmi.
- **FR-02.4**: Rekomendasi personal (`GET /api/v1/opportunities/recommended?majorId=...&level=...`) menyesuaikan jurusan dan jenjang pengguna.
- **FR-02.5**: **Pelacak Lokasi Tujuan (`LocationTrackerCard`)** pada detail peluang menyediakan navigasi mandiri (Rute GPS, Rute Transportasi Umum/Transum, Lihat Peta, Salin Alamat) serta kustomisasi titik lokasi/gedung spesifik per peluang yang tersinkron ke cloud (`PUT /api/v1/bookmarks/pin`) saat login.
- **FR-04.4**: **Notifikasi Email Pengingat Deadline**: `reminderSync.service.ts` mengirim email otomatis via Resend API (`RESEND_API_KEY`) untuk pengingat yang jatuh tempo, dipicu berkala per jam melalui GitHub Actions (`POST /api/v1/reminders/dispatch-due`).

### FR-03 — Scraper Otomatis Per Jam & Filter Anti-Fishy (`scraper/`)
- **FR-03.1**: GitHub Actions (`daily-scraper.yml`) menjalankan `scraper.py` otomatis **setiap 1 jam sekali** (`cron: "0 * * * *"`) dengan *concurrency lock* dan mendukung eksekusi manual (`workflow_dispatch`).
- **FR-03.2**: Scraper mematuhi `robots.txt`, membersihkan parameter tracking iklan (`clean_official_url`), melakukan sanitasi HTML (`sanitize_html`), dan mencegah duplikasi dengan `contentHash`.
- **FR-03.3**: Modul `assess_trust_status` di `sanitizer.py` menilai setiap peluang dan `check_link_health` di `scraper.py` memeriksa kesehatan tautan resmi (`404`/`410` otomatis masuk `PENDING_REVIEW` agar tidak tampil terverifikasi dengan link mati):
  - **FLAGGED_FISHY**: URL shortener (`bit.ly`, `s.id`, `tinyurl.com`, dll.), chat langsung (`wa.me`, `t.me`), URL dengan `@` spoofing, atau indikasi penipuan (uang jaminan, deposit, biaya admin, transfer rekening pribadi, klaim tanpa seleksi).
  - **VERIFIED**: Domain resmi terpercaya (`.go.id`, `.ac.id`, `.edu`, atau `TRUSTED_OFFICIAL_DOMAINS`) dengan protokol `https://` dan bebas red flag.
  - **PENDING_REVIEW**: Domain non-allowlist atau `http://` atau lomba yang menyebut biaya pendaftaran wajar untuk ditinjau admin.
- **FR-03.4**: Hasil setiap eksekusi dicatat ke `ScraperLog` melalui `POST /api/v1/opportunities/scraper-log` dengan autentikasi `X-Internal-Secret`.

### FR-04 — Pengingat Deadline & Notifikasi Terautentikasi
- **FR-04.1**: Halaman `/pengingat` menyediakan CRUD pengingat (`GET/POST/PATCH/DELETE /api/v1/reminders`) untuk tugas kuliah/sekolah (`ASSIGNMENT` dengan `courseName`), tenggat peluang (`OPPORTUNITY`), dan lainnya (`OTHER`), lengkap dengan ringkasan (`active`, `dueWithin24h`, `overdue`, `completed`).
- **FR-04.2**: Pengguna dapat memasang pengingat cepat langsung dari detail peluang melalui tombol **"Ingatkan Deadline"**.
- **FR-04.3**: Seluruh endpoint notifikasi (`GET /api/v1/notifications`, `PATCH /:id/read`, `PATCH /read-all`) wajib menyertakan `Authorization: Bearer <token>` dan melakukan sinkronisasi otomatis pengingat jatuh tempo serta bookmark H-3 (`reminderSync.service.ts`).

### FR-05 — Pelacak Lamaran, Papan Cari Tim & Kontribusi Komunitas
- **FR-05.1**: Pelacak status lamaran (`/lamaran`) tersimpan per akun (`user.id`), otomatis di-reset saat logout, dan dilengkapi **Checklist Persiapan Berkas Interaktif** yang diambil dari persyaratan resmi peluang.
- **FR-05.2**: Papan Cari Tim (`/tim`) memungkinkan mahasiswa membuat ajakan tim lomba/proyek (dengan preset role cepat) serta mencari rekan berdasarkan kompetisi, role (*Frontend, Backend, UI/UX, Data, Bisnis, Riset*), dan kata kunci.
- **FR-05.3**: **Usul Peluang Resmi (`POST /api/v1/opportunities/submit`)**: Pengguna terautentikasi dapat mengusulkan peluang baru yang otomatis disaring anti-fishy dan masuk antrean `PENDING_REVIEW` / `FLAGGED_FISHY` di `/admin`.
- **FR-05.4**: **Ulasan & Tips Seleksi (`GET/POST /api/v1/opportunities/:slug/reviews`)**: Pengguna dapat melihat rating rata-rata serta membagikan tips seleksi alumni/peserta pada halaman detail `/peluang/[slug]`.

### FR-06 — Panel Moderasi Admin (`/admin`)
- **FR-06.1**: Hanya dapat diakses oleh pengguna dengan `role === 'ADMIN'` (`requireRole(['ADMIN'])`).
- **FR-06.2**: Menampilkan ringkasan status (`VERIFIED`, `PENDING_REVIEW`, `FLAGGED_FISHY`), status eksekusi scraper terakhir (`GET /api/v1/opportunities/scraper-status`), serta aksi moderasi: verifikasi, tandai fishy + alasan (`trustReason`), edit `officialApplyUrl` & `targetEducation` (`PATCH /api/v1/opportunities/:id`), arsipkan, atau hapus permanen (`DELETE /api/v1/opportunities/:id`).

### FR-07 — AI Chatbot Anti-Scam & Verifikasi Lokasi (`/api/v1/assistant`)
- **FR-07.1**: `POST /api/v1/assistant/verify-link` memvalidasi keamanan tautan (HTTPS, domain resmi, deteksi URL shortener, chat pribadi, pola penipuan, HTTP status live, serta pencocokan katalog terverifikasi) dan mengembalikan status `AMAN`, `PERLU_WASPADA`, atau `INDIKASI_SCAM`.
- **FR-07.2**: `POST /api/v1/assistant/verify-location` memvalidasi lokasi offline melalui geocoding peta publik (OpenStreetMap Nominatim) dan mengembalikan status `TERVERIFIKASI_DI_PETA`, `ONLINE_PROGRAM`, atau `PERLU_KONFIRMASI_ALAMAT`.
- **FR-07.3**: `POST /api/v1/assistant/chat` menggabungkan hasil verifikasi live di atas dengan dukungan opsional `GEMINI_API_KEY` (dengan fallback deterministik agar bebas halusinasi).

---

## 4. Kebutuhan Non-Fungsional (Non-Functional Requirements)
- **Keamanan**: JWT Bearer Auth dengan guard identitas user (`403` jika `id` kosong), `X-Internal-Secret` untuk scraper & cron internal, rate limiting di balik proxy Vercel (`trust proxy = 1`), dan CORS ketat untuk domain produksi & preview Vercel resmi.
- **Kenyamanan Pengguna (UX)**: Desain minimalis, ringan, dan ramah pengguna baru dengan panduan 3 langkah di beranda, tombol mulai cepat kategori & jenjang, serta filter lanjutan yang ringkas.
- **Keandalan Data**: Validasi domain resmi pada tautan pendaftaran (`officialApplyUrl`), sinkronisasi timezone `Asia/Jakarta` untuk pengingat, dan banner maintenance terkontrol via `NEXT_PUBLIC_SHOW_MAINTENANCE_BANNER`.
