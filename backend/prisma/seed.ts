// backend/prisma/seed.ts
import { PrismaClient, OpportunityCategory, OpportunityStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Bersihkan peluang lama yang sudah kedaluwarsa atau duplikat 2026 agar list tetap aktif & bersih
  await prisma.opportunity.deleteMany({
    where: {
      OR: [
        { deadline: { lt: new Date() } },
        { slug: { in: ['beasiswa-digital-talent-scholarship', 'beasiswa-lpdp-2026'] } },
      ],
    },
  });

  const opportunities = [
    {
      slug: 'beasiswa-lpdp-tahap-1-2027',
      title: 'Informasi Beasiswa & Studi Luar Negeri — Columbia University SPS 2027',
      organizer: 'Columbia University School of Professional Studies',
      category: OpportunityCategory.BEASISWA,
      status: OpportunityStatus.ACTIVE,
      isVerified: true,
      stipendOrPrize: 'Bantuan Biaya Studi & Beasiswa Internasional',
      description: 'Ruang informasi peluang beasiswa dan program pascasarjana internasional di Columbia University School of Professional Studies. Ditujukan bagi mahasiswa tingkat akhir maupun lulusan yang mempersiapkan studi lanjut ke luar negeri.',
      location: 'Luar Negeri (New York, USA)',
      requirements: JSON.stringify([
        'Lulusan S1/D4 atau mahasiswa tingkat akhir dengan transkrip akademik baik',
        'Memiliki sertifikat kemampuan bahasa Inggris (TOEFL/IELTS) yang masih berlaku',
        'Melampirkan esai tujuan studi, CV, dan surat rekomendasi akademik',
      ]),
      deadline: new Date('2027-02-28'),
      sourceUrl: 'https://sps.columbia.edu/landing/sps-brand?utm_campaign=nn-fy2627-brand&utm_source=google&utm_medium=cpc&utm_content=1060554&agency_id=1060554&utm_term=scholarship%20program&campaign_id=24056174310&gad_source=1&gad_campaignid=24056174310&gbraid=0AAAAAphqpw_52WGl0EEB4YIPVAZvUTYQi&gclid=Cj0KCQiA0JPZBhDlARIsABD51_G4i_IwvHNlq7qEMdX9m7maGIASH9UU1Qqg5VZx10sJuFlGJGIAZKEaAnKHEALw_wcB',
      sourceDomain: 'sps.columbia.edu',
      contentHash: 'columbia-sps-lpdp-2027-hash',
    },
    {
      slug: 'pkm-simbelmawa-kemdiktisaintek-2027',
      title: 'Informasi Program Kreativitas Mahasiswa (PKM) & Menuju PIMNAS 2027',
      organizer: 'SIMBELMAWA Kemdiktisaintek RI',
      category: OpportunityCategory.LOMBA,
      status: OpportunityStatus.ACTIVE,
      isVerified: true,
      stipendOrPrize: 'Hibah Pendanaan Riset & Tiket PIMNAS',
      description: 'Ruang informasi ajang pendanaan dan kompetisi proposal kreativitas ilmiah mahasiswa tingkat nasional (PKM) menuju PIMNAS. Informasi resmi dan pengajuan proposal mengacu pada portal SIMBELMAWA Kemdiktisaintek.',
      location: 'Nasional (Kampus Masing-Masing & PIMNAS)',
      requirements: JSON.stringify([
        'Mahasiswa aktif D3/D4/S1 terdaftar di PDDikti',
        'Tim beranggotakan 3–5 mahasiswa dengan 1 dosen pendamping',
        'Proposal disahkan oleh pimpinan bidang kemahasiswaan perguruan tinggi',
      ]),
      deadline: new Date('2027-03-15'),
      sourceUrl: 'https://simbelmawa.kemdiktisaintek.go.id/portal/',
      sourceDomain: 'simbelmawa.kemdiktisaintek.go.id',
      contentHash: 'pkm-pimnas-2027-hash',
    },
    {
      slug: 'magenta-bumn-magang-mahasiswa-2027',
      title: 'MAGENTA BUMN 2027 — Magang Generasi Bertalenta',
      organizer: 'Kementerian BUMN & FHCI',
      category: OpportunityCategory.MAGANG,
      status: OpportunityStatus.ACTIVE,
      isVerified: true,
      stipendOrPrize: 'Sertifikat Resmi BUMN + Uang Saku',
      description: 'Portal magang terpadu di berbagai perusahaan BUMN Indonesia untuk mahasiswa aktif dan fresh graduate guna merasakan pengalaman kerja nyata di ekosistem BUMN.',
      location: 'Seluruh Indonesia (On-site / Hybrid)',
      requirements: JSON.stringify([
        'Mahasiswa aktif D3/D4/S1 atau fresh graduate sesuai formasi BUMN',
        'Melampirkan CV, transkrip nilai terbaru, dan surat pengantar kampus',
        'Berkomitmen mengikuti program magang hingga selesai',
      ]),
      deadline: new Date('2027-04-30'),
      sourceUrl: 'https://magentaku.id/',
      sourceDomain: 'magentaku.id',
      contentHash: 'magenta-bumn-2027-hash',
    },
    {
      slug: 'msib-kampus-merdeka-2027',
      title: 'Informasi Program Merdeka Belajar Kampus Merdeka (MBKM) 2027',
      organizer: 'Kemdiktisaintek — Portal Informasi MBKM (LLDIKTI VIII)',
      category: OpportunityCategory.MBKM,
      status: OpportunityStatus.ACTIVE,
      isVerified: true,
      stipendOrPrize: 'Konversi hingga 20 SKS + Pengalaman Industri',
      description: 'Portal informasi resmi program Merdeka Belajar Kampus Merdeka (MBKM) Kemdiktisaintek, mencakup panduan Magang dan Studi Independen serta mekanisme pengakuan SKS bagi mahasiswa aktif.',
      location: 'Nasional (Remote / On-site)',
      requirements: JSON.stringify([
        'Mahasiswa aktif D2/D3/D4/S1 terdaftar di perguruan tinggi di bawah Kemdiktisaintek',
        'Memenuhi ketentuan semester minimal sesuai program pilihan',
        'Mendapat persetujuan dan surat rekomendasi dari perguruan tinggi asal',
      ]),
      deadline: new Date('2027-05-20'),
      sourceUrl: 'https://lldikti8.kemdiktisaintek.go.id/mbkm/',
      sourceDomain: 'lldikti8.kemdiktisaintek.go.id',
      contentHash: 'mbkm-lldikti8-2027-hash',
    },
    {
      slug: 'djarum-beasiswa-plus-2027',
      title: 'Djarum Beasiswa Plus Angkatan 2027/2028',
      organizer: 'Djarum Foundation',
      category: OpportunityCategory.BEASISWA,
      status: OpportunityStatus.ACTIVE,
      isVerified: true,
      stipendOrPrize: 'Rp 1.000.000 / bulan + Leadership Training',
      description: 'Program beasiswa prestasi bagi mahasiswa S1/D4 semester 4 di PTN/PTS mitra, lengkap dengan pelatihan soft skills Nation Building, Character Building, dan Leadership.',
      location: 'Seluruh Indonesia',
      requirements: JSON.stringify([
        'Mahasiswa aktif S1/D4 semester 4 di perguruan tinggi mitra',
        'IPK minimum 3.00–3.20 pada semester 3',
        'Aktif berorganisasi atau kepanitiaan di dalam maupun luar kampus',
      ]),
      deadline: new Date('2027-05-31'),
      sourceUrl: 'https://djarumbeasiswaplus.org/',
      sourceDomain: 'djarumbeasiswaplus.org',
      contentHash: 'djarum-plus-2027-hash',
    },
    {
      slug: 'gemastik-puspresnas-2027',
      title: 'Informasi GEMASTIK 2027 — Pagelaran Mahasiswa Nasional TIK',
      organizer: 'Pusat Prestasi Nasional (Kemendikdasmen RI)',
      category: OpportunityCategory.LOMBA,
      status: OpportunityStatus.ACTIVE,
      isVerified: true,
      stipendOrPrize: 'Medali Nasional Puspresnas & Dana Pembinaan',
      description: 'Ruang informasi kompetisi TIK antar mahasiswa se-Indonesia (Pemrograman, Cyber Security, Data Mining, UX Design, IoT, dan Perangkat Lunak). Informasi resmi dikelola oleh Pusat Prestasi Nasional.',
      location: 'Daring & Final Luring Kampus Mitra',
      requirements: JSON.stringify([
        'Mahasiswa aktif D3/D4/S1 terdaftar resmi di PDDikti',
        '1 Tim terdiri dari 3 mahasiswa dari perguruan tinggi yang sama',
        'Didampingi 1 dosen pembimbing resmi dari kampus asal',
      ]),
      deadline: new Date('2027-06-30'),
      sourceUrl: 'http://pusatprestasinasional.kemendikdasmen.go.id/',
      sourceDomain: 'pusatprestasinasional.kemendikdasmen.go.id',
      contentHash: 'gemastik-2027-hash',
    },
    {
      slug: 'beasiswa-unggulan-kemendikdasmen-2027',
      title: 'Beasiswa Unggulan Masyarakat Berprestasi 2027',
      organizer: 'Kementerian Pendidikan Dasar dan Menengah RI',
      category: OpportunityCategory.BEASISWA,
      status: OpportunityStatus.ACTIVE,
      isVerified: true,
      stipendOrPrize: 'Biaya Pendidikan Penuh + Biaya Hidup',
      description: 'Beasiswa pemerintah bagi mahasiswa berprestasi akademik maupun non-akademik tingkat nasional/internasional untuk jenjang S1, S2, dan S3.',
      location: 'Seluruh Indonesia',
      requirements: JSON.stringify([
        'Mahasiswa baru atau mahasiswa on-going maksimal semester 3',
        'Memiliki sertifikat prestasi tingkat nasional atau internasional',
        'IPK minimal 3.25 untuk mahasiswa on-going',
      ]),
      deadline: new Date('2027-08-15'),
      sourceUrl: 'https://beasiswaunggulan.kemendikdasmen.go.id/',
      sourceDomain: 'beasiswaunggulan.kemendikdasmen.go.id',
      contentHash: 'beasiswa-unggulan-2027-hash',
    },
    {
      slug: 'digital-talent-scholarship-komdigi-2027',
      title: 'Informasi Digital Talent Scholarship (FGA) 2027',
      organizer: 'Kementerian Komunikasi dan Digital RI (Komdigi)',
      category: OpportunityCategory.MBKM,
      status: OpportunityStatus.ACTIVE,
      isVerified: true,
      stipendOrPrize: 'Pelatihan Intensif & Sertifikasi Global Gratis',
      description: 'Ruang informasi program pengembangan talenta digital nasional (Cloud Computing, AI, Cyber Security, Data Science) dari Kementerian Komunikasi dan Digital RI. Pantau pengumuman resmi pada portal Komdigi.',
      location: 'Online / Seluruh Indonesia',
      requirements: JSON.stringify([
        'Warga Negara Indonesia, mahasiswa tingkat akhir atau fresh graduate',
        'Memiliki perangkat komputer dan koneksi internet memadai',
        'Lolos seleksi substansi dasar sesuai akademi pilihan',
      ]),
      deadline: new Date('2027-04-15'),
      sourceUrl: 'https://www.komdigi.go.id/',
      sourceDomain: 'komdigi.go.id',
      contentHash: 'dts-komdigi-2027-hash',
    },
    {
      slug: 'goto-internship-program-2027',
      title: 'Informasi Peluang Magang & Karir Mahasiswa GoTo Group 2027',
      organizer: 'GoTo Group (Gojek, Tokopedia & GoTo Financial)',
      category: OpportunityCategory.MAGANG,
      status: OpportunityStatus.ACTIVE,
      isVerified: true,
      stipendOrPrize: 'Uang Saku Kompetitif + Pengalaman Industri',
      description: 'Ruang informasi peluang magang dan pengembangan talenta muda di ekosistem GoTo Group untuk mahasiswa bidang Engineering, Product, Data, dan Bisnis. Pendaftaran dan lowongan resmi tersedia melalui portal karir GoTo.',
      location: 'Jakarta Selatan (Hybrid)',
      requirements: JSON.stringify([
        'Mahasiswa aktif S1/D4 Ilmu Komputer, Teknik Informatika, Bisnis, atau setara',
        'Memiliki minat dan dasar kuat di bidang teknologi atau produk digital',
        'Tersedia untuk mengikuti program sesuai jadwal yang dibuka di portal resmi GoTo',
      ]),
      deadline: new Date('2027-03-31'),
      sourceUrl: 'https://www.gotocompany.com/careers',
      sourceDomain: 'gotocompany.com',
      contentHash: 'goto-careers-2027-hash',
    },
  ];

  for (const item of opportunities) {
    await prisma.opportunity.upsert({
      where: { slug: item.slug },
      update: item,
      create: item,
    });
  }

  // Seed Jurusan (Majors)
  const majorSeedList = [
    { name: 'Teknik Informatika / Ilmu Komputer', category: 'Teknologi & Rekayasa' },
    { name: 'Sistem Informasi', category: 'Teknologi & Rekayasa' },
    { name: 'Teknik Elektro & Robotika', category: 'Teknologi & Rekayasa' },
    { name: 'Manajemen & Bisnis', category: 'Ekonomi & Bisnis' },
    { name: 'Akuntansi & Keuangan', category: 'Ekonomi & Bisnis' },
    { name: 'Desain Komunikasi Visual (DKV)', category: 'Seni & Kreatif' },
    { name: 'Semua Jurusan (Multi-disiplin)', category: 'Umum' },
  ];

  const majorsMap: Record<string, string> = {};
  for (const m of majorSeedList) {
    const major = await prisma.major.upsert({
      where: { name: m.name },
      update: { category: m.category },
      create: m,
    });
    majorsMap[m.name] = major.id;
  }

  // Hubungkan Peluang dengan Jurusan yang relevan
  const allOpps = await prisma.opportunity.findMany();
  for (const opp of allOpps) {
    const targetMajors: string[] = ['Semua Jurusan (Multi-disiplin)'];
    if (
      opp.slug.includes('goto') ||
      opp.slug.includes('gemastik') ||
      opp.slug.includes('digital-talent')
    ) {
      targetMajors.push(
        'Teknik Informatika / Ilmu Komputer',
        'Sistem Informasi',
        'Teknik Elektro & Robotika',
        'Desain Komunikasi Visual (DKV)'
      );
    }
    if (opp.slug.includes('magenta') || opp.slug.includes('msib')) {
      targetMajors.push(
        'Teknik Informatika / Ilmu Komputer',
        'Sistem Informasi',
        'Manajemen & Bisnis',
        'Akuntansi & Keuangan'
      );
    }

    for (const majorName of targetMajors) {
      const majorId = majorsMap[majorName];
      if (!majorId) continue;
      await prisma.opportunityMajor.upsert({
        where: {
          opportunityId_majorId: {
            opportunityId: opp.id,
            majorId,
          },
        },
        update: {},
        create: {
          opportunityId: opp.id,
          majorId,
        },
      });
    }
  }

  // Seed contoh TeamPost untuk Kompetisi (jika belum ada)
  const gemastikOpp = allOpps.find((o) => o.slug === 'gemastik-puspresnas-2027');
  const pkmOpp = allOpps.find((o) => o.slug === 'pkm-simbelmawa-kemdiktisaintek-2027');
  const existingTeams = await prisma.teamPost.count();
  if (existingTeams === 0) {
    if (gemastikOpp) {
      await prisma.teamPost.create({
        data: {
          opportunityId: gemastikOpp.id,
          leaderName: 'Raka Pratama',
          leaderMajor: 'Teknik Informatika',
          neededRoles: JSON.stringify(['UI/UX Designer', 'Frontend Developer']),
          description: 'Sedang mencari 2 anggota tim untuk divisi Pengembangan Perangkat Lunak GEMASTIK 2027. Konsep aplikasi edukasi inklusif sudah siap.',
          contactChannel: 'whatsapp',
          contactValue: 'https://wa.me/6281234567890',
        },
      });
    }
    if (pkmOpp) {
      await prisma.teamPost.create({
        data: {
          opportunityId: pkmOpp.id,
          leaderName: 'Nadia Kusuma',
          leaderMajor: 'Sistem Informasi',
          neededRoles: JSON.stringify(['Riset & Penulis Ilmiah', 'IoT / Hardware Engineer']),
          description: 'Membentuk tim PKM-KC bidang Smart Agriculture. Sudah ada 1 dosen pembimbing, mencari anggota yang siap riset bareng.',
          contactChannel: 'email',
          contactValue: 'nadia.pkm2027@mahasiswa.ac.id',
        },
      });
    }
  }

  console.log('✅ Seeding 2027 active opportunities, majors & sample teams completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
