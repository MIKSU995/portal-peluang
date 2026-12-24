// backend/prisma/seed-majors.ts
import { PrismaClient, EducationLevel } from '@prisma/client';

const prisma = new PrismaClient();

const MAJORS: Array<{ name: string; category: string; level: EducationLevel }> = [
  // --- UMUM (Lintas Jenjang) ---
  { name: 'Semua Jurusan (Multi-disiplin)', category: 'Umum', level: EducationLevel.ALL },

  // --- SMA / MA ---
  { name: 'SMA - MIPA / IPA', category: 'Sains & Matematika', level: EducationLevel.SMA },
  { name: 'SMA - IPS / Sosial', category: 'Sosial & Humaniora', level: EducationLevel.SMA },
  { name: 'SMA - Bahasa & Budaya', category: 'Bahasa & Sastra', level: EducationLevel.SMA },
  { name: 'SMA - Umum / Kurikulum Merdeka', category: 'Umum', level: EducationLevel.SMA },

  // --- SMK ---
  { name: 'SMK - Teknik Komputer dan Jaringan (TKJ)', category: 'Teknologi & Rekayasa', level: EducationLevel.SMK },
  { name: 'SMK - Rekayasa Perangkat Lunak (RPL / PPLG)', category: 'Teknologi & Rekayasa', level: EducationLevel.SMK },
  { name: 'SMK - Desain Komunikasi Visual (DKV / Multimedia)', category: 'Seni & Kreatif', level: EducationLevel.SMK },
  { name: 'SMK - Akuntansi dan Keuangan Lembaga (AKL)', category: 'Ekonomi & Bisnis', level: EducationLevel.SMK },
  { name: 'SMK - Manajemen Perkantoran (OTKP / MPLB)', category: 'Ekonomi & Bisnis', level: EducationLevel.SMK },
  { name: 'SMK - Bisnis Daring dan Pemasaran (BDP)', category: 'Ekonomi & Bisnis', level: EducationLevel.SMK },
  { name: 'SMK - Teknik Otomotif / TKR', category: 'Teknologi & Rekayasa', level: EducationLevel.SMK },
  { name: 'SMK - Teknik Elektronika / Mekatronika', category: 'Teknologi & Rekayasa', level: EducationLevel.SMK },
  { name: 'SMK - Perhotelan & Pariwisata', category: 'Pariwisata & Layanan', level: EducationLevel.SMK },
  { name: 'SMK - Kuliner / Tata Boga', category: 'Pariwisata & Layanan', level: EducationLevel.SMK },
  { name: 'SMK - Farmasi / Layanan Kesehatan', category: 'Kesehatan', level: EducationLevel.SMK },

  // --- KULIAH (D3 / D4 / S1) — 6 jurusan lama tetap pakai UUID & category aslinya ---
  { name: 'Teknik Informatika / Ilmu Komputer', category: 'Teknologi & Rekayasa', level: EducationLevel.KULIAH },
  { name: 'Sistem Informasi', category: 'Teknologi & Rekayasa', level: EducationLevel.KULIAH },
  { name: 'Teknik Elektro & Robotika', category: 'Teknologi & Rekayasa', level: EducationLevel.KULIAH },
  { name: 'Desain Komunikasi Visual (DKV)', category: 'Seni & Kreatif', level: EducationLevel.KULIAH },
  { name: 'Akuntansi & Keuangan', category: 'Ekonomi & Bisnis', level: EducationLevel.KULIAH },
  { name: 'Manajemen & Bisnis', category: 'Ekonomi & Bisnis', level: EducationLevel.KULIAH },

  // --- KULIAH (Tambahan Baru) ---
  { name: 'Sains Data / Statistika', category: 'Teknologi & Rekayasa', level: EducationLevel.KULIAH },
  { name: 'Keamanan Siber (Cyber Security)', category: 'Teknologi & Rekayasa', level: EducationLevel.KULIAH },
  { name: 'Teknik Industri', category: 'Teknologi & Rekayasa', level: EducationLevel.KULIAH },
  { name: 'Teknik Sipil & Lingkungan', category: 'Teknologi & Rekayasa', level: EducationLevel.KULIAH },
  { name: 'Teknik Mesin', category: 'Teknologi & Rekayasa', level: EducationLevel.KULIAH },
  { name: 'Arsitektur & Tata Ruang', category: 'Seni & Kreatif', level: EducationLevel.KULIAH },
  { name: 'Ilmu Komunikasi & Public Relations', category: 'Sosial & Humaniora', level: EducationLevel.KULIAH },
  { name: 'Hukum', category: 'Sosial & Humaniora', level: EducationLevel.KULIAH },
  { name: 'Psikologi', category: 'Sosial & Humaniora', level: EducationLevel.KULIAH },
  { name: 'Hubungan Internasional', category: 'Sosial & Humaniora', level: EducationLevel.KULIAH },
  { name: 'Ekonomi Pembangunan & Perpajakan', category: 'Ekonomi & Bisnis', level: EducationLevel.KULIAH },
  { name: 'Logistik & Rantai Pasok', category: 'Ekonomi & Bisnis', level: EducationLevel.KULIAH },
  { name: 'Pendidikan / Keguruan', category: 'Pendidikan', level: EducationLevel.KULIAH },
  { name: 'Sastra & Bahasa Asing', category: 'Bahasa & Sastra', level: EducationLevel.KULIAH },
  { name: 'Kedokteran & Kesehatan Masyarakat', category: 'Kesehatan', level: EducationLevel.KULIAH },
  { name: 'Farmasi', category: 'Kesehatan', level: EducationLevel.KULIAH },
  { name: 'Keperawatan & Kebidanan', category: 'Kesehatan', level: EducationLevel.KULIAH },
  { name: 'Pertanian & Agribisnis', category: 'Pertanian & Pangan', level: EducationLevel.KULIAH },
  { name: 'Pariwisata & Perhotelan', category: 'Pariwisata & Layanan', level: EducationLevel.KULIAH },
];

async function main() {
  for (const major of MAJORS) {
    await prisma.major.upsert({
      where: { name: major.name },
      // Tidak menimpa category lama agar 7 data awal tetap konsisten
      update: { level: major.level },
      create: major,
    });
  }

  const counts = await prisma.major.groupBy({
    by: ['level'],
    _count: { _all: true },
  });

  console.log('Seed master jurusan selesai:', counts);
}

main()
  .catch((e) => {
    console.error('Gagal seed jurusan:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });