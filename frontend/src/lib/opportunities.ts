import type { EducationLevel, TrustStatus } from '@/types';

export interface MajorItem {
  id: string;
  name: string;
  category: string;
  educationLevel?: EducationLevel;
}

export interface OpportunityItem {
  id: string;
  slug: string;
  title: string;
  company: string;
  organizer: string;
  category: string;
  type: string;
  location: string;
  deadline: string;
  stipend: string;
  description: string;
  requirements: string[];
  majors?: MajorItem[];
  verified: boolean;
  isVerified: boolean;
  trustStatus?: TrustStatus;
  trustReason?: string | null;
  targetEducation?: EducationLevel;
  officialApplyUrl?: string | null;
  sourceUrl?: string;
  isBookmarked?: boolean;
  link: string;
  registrationUrl: string;
}

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
).replace(/\/+$/, '');

export const OPPORTUNITY_CATEGORIES = [
  { id: 'Semua', label: 'Semua Peluang' },
  { id: 'Magang', label: 'Magang Kerja' },
  { id: 'Beasiswa', label: 'Beasiswa' },
  { id: 'Kompetisi', label: 'Kompetisi / Lomba' },
  { id: 'MBKM', label: 'MBKM Kemdikbud' },
];

export const EDUCATION_LEVEL_OPTIONS: { id: EducationLevel; label: string }[] = [
  { id: 'ALL', label: 'Semua Jenjang' },
  { id: 'SMA', label: 'SMA / MA' },
  { id: 'SMK', label: 'SMK' },
  { id: 'KULIAH', label: 'Kuliah' },
];

export function getEducationLevelLabel(level?: EducationLevel): string {
  switch (level) {
    case 'SMA':
      return 'SMA / MA';
    case 'SMK':
      return 'SMK';
    case 'KULIAH':
      return 'Kuliah';
    default:
      return 'Semua Jenjang';
  }
}

export function getTrustStatusMeta(status?: TrustStatus, isVerified?: boolean) {
  const effective: TrustStatus = status || (isVerified ? 'VERIFIED' : 'PENDING_REVIEW');
  if (effective === 'VERIFIED') {
    return {
      status: effective,
      label: 'Terverifikasi',
      badgeClass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
      isVerified: true,
    };
  }
  if (effective === 'FLAGGED_FISHY') {
    return {
      status: effective,
      label: 'Ditandai Mencurigakan',
      badgeClass: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
      isVerified: false,
    };
  }
  return {
    status: effective,
    label: 'Menunggu Tinjauan',
    badgeClass: 'bg-amber-400/10 text-amber-300 border-amber-400/25',
    isVerified: false,
  };
}

export function getOpportunityApplyUrl(
  opp: Pick<OpportunityItem, 'officialApplyUrl' | 'registrationUrl' | 'sourceUrl' | 'link'>
): string {
  return opp.officialApplyUrl || opp.registrationUrl || opp.sourceUrl || opp.link || '#';
}

export function getOfficialDomainLabel(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return 'Portal Resmi';
  }
}

export function buildDestinationQuery(
  organizer: string,
  location: string,
  customPin?: string
): string {
  if (customPin && customPin.trim()) {
    return customPin.trim();
  }
  const cleanLoc = (location || '')
    .replace(/\((?:hybrid|remote|on-site|online|kampus[^)]*)\)/gi, '')
    .trim();
  const cleanOrg = (organizer || '').replace(/\(.*?\)/g, '').trim();
  if (!cleanLoc || /online|seluruh indonesia|nasional/i.test(cleanLoc)) {
    return cleanOrg || cleanLoc || 'Indonesia';
  }
  return `${cleanOrg} ${cleanLoc}`.trim();
}

export function getGoogleMapsSearchUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function getGoogleMapsDirectionsUrl(
  query: string,
  travelMode: 'driving' | 'transit' | 'two_wheeler' = 'driving'
): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    query
  )}&travelmode=${travelMode}`;
}

export const SAMPLE_OPPORTUNITIES: OpportunityItem[] = [
  {
    id: '1',
    slug: 'beasiswa-lpdp-tahap-1-2027',
    title: 'Informasi Beasiswa & Studi Luar Negeri — Columbia University SPS 2027',
    company: 'Columbia University School of Professional Studies',
    organizer: 'Columbia University School of Professional Studies',
    category: 'Beasiswa',
    type: 'Beasiswa & Studi Internasional',
    location: 'Luar Negeri (New York, USA)',
    deadline: '2027-02-28',
    stipend: 'Bantuan Biaya Studi & Beasiswa Internasional',
    description:
      'Ruang informasi peluang beasiswa dan program pascasarjana internasional di Columbia University School of Professional Studies. Ditujukan bagi mahasiswa tingkat akhir maupun lulusan yang mempersiapkan studi lanjut ke luar negeri.',
    requirements: [
      'Lulusan S1/D4 atau mahasiswa tingkat akhir dengan transkrip akademik baik',
      'Memiliki sertifikat kemampuan bahasa Inggris (TOEFL/IELTS) yang masih berlaku',
      'Melampirkan esai tujuan studi, CV, dan surat rekomendasi akademik',
    ],
    verified: true,
    isVerified: true,
    link: 'https://sps.columbia.edu/landing/sps-brand?utm_campaign=nn-fy2627-brand&utm_source=google&utm_medium=cpc&utm_content=1060554&agency_id=1060554&utm_term=scholarship%20program&campaign_id=24056174310&gad_source=1&gad_campaignid=24056174310&gbraid=0AAAAAphqpw_52WGl0EEB4YIPVAZvUTYQi&gclid=Cj0KCQiA0JPZBhDlARIsABD51_G4i_IwvHNlq7qEMdX9m7maGIASH9UU1Qqg5VZx10sJuFlGJGIAZKEaAnKHEALw_wcB',
    registrationUrl:
      'https://sps.columbia.edu/landing/sps-brand?utm_campaign=nn-fy2627-brand&utm_source=google&utm_medium=cpc&utm_content=1060554&agency_id=1060554&utm_term=scholarship%20program&campaign_id=24056174310&gad_source=1&gad_campaignid=24056174310&gbraid=0AAAAAphqpw_52WGl0EEB4YIPVAZvUTYQi&gclid=Cj0KCQiA0JPZBhDlARIsABD51_G4i_IwvHNlq7qEMdX9m7maGIASH9UU1Qqg5VZx10sJuFlGJGIAZKEaAnKHEALw_wcB',
  },
  {
    id: '2',
    slug: 'pkm-simbelmawa-kemdiktisaintek-2027',
    title: 'Informasi Program Kreativitas Mahasiswa (PKM) & Menuju PIMNAS 2027',
    company: 'SIMBELMAWA Kemdiktisaintek RI',
    organizer: 'SIMBELMAWA Kemdiktisaintek RI',
    category: 'Kompetisi',
    type: 'Kompetisi & Hibah Riset Nasional',
    location: 'Nasional (Kampus & PIMNAS)',
    deadline: '2027-03-15',
    stipend: 'Hibah Pendanaan Riset & Tiket PIMNAS',
    description:
      'Ruang informasi ajang pendanaan dan kompetisi proposal kreativitas ilmiah mahasiswa tingkat nasional (PKM) menuju PIMNAS. Informasi resmi dan pengajuan proposal mengacu pada portal SIMBELMAWA Kemdiktisaintek.',
    requirements: [
      'Mahasiswa aktif D3/D4/S1 terdaftar di PDDikti',
      'Tim beranggotakan 3–5 mahasiswa dengan 1 dosen pendamping',
      'Proposal disahkan oleh pimpinan bidang kemahasiswaan perguruan tinggi',
    ],
    verified: true,
    isVerified: true,
    link: 'https://simbelmawa.kemdiktisaintek.go.id/portal/',
    registrationUrl: 'https://simbelmawa.kemdiktisaintek.go.id/portal/',
  },
  {
    id: '3',
    slug: 'magenta-bumn-magang-mahasiswa-2027',
    title: 'MAGENTA BUMN 2027 — Magang Generasi Bertalenta',
    company: 'Kementerian BUMN & FHCI',
    organizer: 'Kementerian BUMN & FHCI',
    category: 'Magang',
    type: 'Magang Resmi BUMN',
    location: 'Seluruh Indonesia (On-site / Hybrid)',
    deadline: '2027-04-30',
    stipend: 'Sertifikat Resmi BUMN + Uang Saku',
    description:
      'Portal magang terpadu di berbagai perusahaan BUMN Indonesia untuk mahasiswa aktif dan fresh graduate guna merasakan pengalaman kerja nyata di ekosistem BUMN.',
    requirements: [
      'Mahasiswa aktif D3/D4/S1 atau fresh graduate sesuai formasi BUMN',
      'Melampirkan CV, transkrip nilai terbaru, dan surat pengantar kampus',
      'Berkomitmen mengikuti program magang hingga selesai',
    ],
    verified: true,
    isVerified: true,
    link: 'https://magentaku.id/',
    registrationUrl: 'https://magentaku.id/',
  },
  {
    id: '4',
    slug: 'msib-kampus-merdeka-2027',
    title: 'Informasi Program Merdeka Belajar Kampus Merdeka (MBKM) 2027',
    company: 'Kemdiktisaintek — Portal Informasi MBKM (LLDIKTI VIII)',
    organizer: 'Kemdiktisaintek — Portal Informasi MBKM (LLDIKTI VIII)',
    category: 'MBKM',
    type: 'Program MBKM Kemdiktisaintek',
    location: 'Nasional (Remote / On-site)',
    deadline: '2027-05-20',
    stipend: 'Konversi hingga 20 SKS + Pengalaman Industri',
    description:
      'Portal informasi resmi program Merdeka Belajar Kampus Merdeka (MBKM) Kemdiktisaintek, mencakup panduan Magang dan Studi Independen serta mekanisme pengakuan SKS bagi mahasiswa aktif.',
    requirements: [
      'Mahasiswa aktif D2/D3/D4/S1 terdaftar di perguruan tinggi di bawah Kemdiktisaintek',
      'Memenuhi ketentuan semester minimal sesuai program pilihan',
      'Mendapat persetujuan dan surat rekomendasi dari perguruan tinggi asal',
    ],
    verified: true,
    isVerified: true,
    link: 'https://lldikti8.kemdiktisaintek.go.id/mbkm/',
    registrationUrl: 'https://lldikti8.kemdiktisaintek.go.id/mbkm/',
  },
  {
    id: '5',
    slug: 'djarum-beasiswa-plus-2027',
    title: 'Djarum Beasiswa Plus Angkatan 2027/2028',
    company: 'Djarum Foundation',
    organizer: 'Djarum Foundation',
    category: 'Beasiswa',
    type: 'Beasiswa Prestasi + Soft Skills',
    location: 'Seluruh Indonesia',
    deadline: '2027-05-31',
    stipend: 'Rp 1.000.000 / bulan + Leadership Training',
    description:
      'Program beasiswa prestasi bagi mahasiswa S1/D4 semester 4 di PTN/PTS mitra, lengkap dengan pelatihan soft skills Nation Building, Character Building, dan Leadership.',
    requirements: [
      'Mahasiswa aktif S1/D4 semester 4 di perguruan tinggi mitra',
      'IPK minimum 3.00–3.20 pada semester 3',
      'Aktif berorganisasi atau kepanitiaan di dalam maupun luar kampus',
    ],
    verified: true,
    isVerified: true,
    link: 'https://djarumbeasiswaplus.org/',
    registrationUrl: 'https://djarumbeasiswaplus.org/',
  },
  {
    id: '6',
    slug: 'gemastik-puspresnas-2027',
    title: 'Informasi GEMASTIK 2027 — Pagelaran Mahasiswa Nasional TIK',
    company: 'Pusat Prestasi Nasional (Kemendikdasmen RI)',
    organizer: 'Pusat Prestasi Nasional (Kemendikdasmen RI)',
    category: 'Kompetisi',
    type: 'Kompetisi Nasional TIK',
    location: 'Daring & Final Luring Kampus Mitra',
    deadline: '2027-06-30',
    stipend: 'Medali Nasional Puspresnas & Dana Pembinaan',
    description:
      'Ruang informasi kompetisi TIK antar mahasiswa se-Indonesia (Pemrograman, Cyber Security, Data Mining, UX Design, IoT, dan Perangkat Lunak). Informasi resmi dikelola oleh Pusat Prestasi Nasional.',
    requirements: [
      'Mahasiswa aktif D3/D4/S1 terdaftar resmi di PDDikti',
      '1 Tim terdiri dari 3 mahasiswa dari perguruan tinggi yang sama',
      'Didampingi 1 dosen pembimbing resmi dari kampus asal',
    ],
    verified: true,
    isVerified: true,
    link: 'http://pusatprestasinasional.kemendikdasmen.go.id/',
    registrationUrl: 'http://pusatprestasinasional.kemendikdasmen.go.id/',
  },
  {
    id: '7',
    slug: 'goto-internship-program-2027',
    title: 'Informasi Peluang Magang & Karir Mahasiswa GoTo Group 2027',
    company: 'GoTo Group (Gojek, Tokopedia & GoTo Financial)',
    organizer: 'GoTo Group (Gojek, Tokopedia & GoTo Financial)',
    category: 'Magang',
    type: 'Magang & Karir Industri Teknologi',
    location: 'Jakarta Selatan (Hybrid)',
    deadline: '2027-03-31',
    stipend: 'Uang Saku Kompetitif + Pengalaman Industri',
    description:
      'Ruang informasi peluang magang dan pengembangan talenta muda di ekosistem GoTo Group untuk mahasiswa bidang Engineering, Product, Data, dan Bisnis. Pendaftaran dan lowongan resmi tersedia melalui portal karir GoTo.',
    requirements: [
      'Mahasiswa aktif S1/D4 Ilmu Komputer, Teknik Informatika, Bisnis, atau setara',
      'Memiliki minat dan dasar kuat di bidang teknologi atau produk digital',
      'Tersedia untuk mengikuti program sesuai jadwal yang dibuka di portal resmi GoTo',
    ],
    verified: true,
    isVerified: true,
    link: 'https://www.gotocompany.com/careers',
    registrationUrl: 'https://www.gotocompany.com/careers',
  },
  {
    id: '8',
    slug: 'digital-talent-scholarship-komdigi-2027',
    title: 'Informasi Digital Talent Scholarship (FGA) 2027',
    company: 'Kementerian Komunikasi dan Digital RI (Komdigi)',
    organizer: 'Kementerian Komunikasi dan Digital RI (Komdigi)',
    category: 'MBKM',
    type: 'Pelatihan & Sertifikasi Digital Nasional',
    location: 'Online / Seluruh Indonesia',
    deadline: '2027-04-15',
    stipend: 'Pelatihan Intensif & Sertifikasi Global Gratis',
    description:
      'Ruang informasi program pengembangan talenta digital nasional (Cloud Computing, AI, Cyber Security, Data Science) dari Kementerian Komunikasi dan Digital RI. Pantau pengumuman resmi pada portal Komdigi.',
    requirements: [
      'Warga Negara Indonesia, mahasiswa tingkat akhir atau fresh graduate',
      'Memiliki perangkat komputer dan koneksi internet memadai',
      'Lolos seleksi substansi dasar sesuai akademi pilihan',
    ],
    verified: true,
    isVerified: true,
    link: 'https://www.komdigi.go.id/',
    registrationUrl: 'https://www.komdigi.go.id/',
  },
  {
    id: '9',
    slug: 'beasiswa-unggulan-kemendikdasmen-2027',
    title: 'Beasiswa Unggulan Masyarakat Berprestasi 2027',
    company: 'Kementerian Pendidikan Dasar dan Menengah RI',
    organizer: 'Kementerian Pendidikan Dasar dan Menengah RI',
    category: 'Beasiswa',
    type: 'Beasiswa Penuh Pemerintah',
    location: 'Seluruh Indonesia',
    deadline: '2027-08-15',
    stipend: 'Biaya Pendidikan Penuh + Biaya Hidup',
    description:
      'Ruang informasi beasiswa pemerintah bagi mahasiswa berprestasi akademik maupun non-akademik tingkat nasional/internasional untuk jenjang S1, S2, dan S3.',
    requirements: [
      'Mahasiswa baru atau mahasiswa on-going maksimal semester 3',
      'Memiliki sertifikat prestasi tingkat nasional atau internasional',
      'IPK minimal 3.25 untuk mahasiswa on-going',
    ],
    verified: true,
    isVerified: true,
    link: 'https://beasiswaunggulan.kemendikdasmen.go.id/',
    registrationUrl: 'https://beasiswaunggulan.kemendikdasmen.go.id/',
  },
];

export function mapBackendOpportunity(item: any): OpportunityItem {
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    company: item.organizer,
    organizer: item.organizer,
    category:
      item.category === 'MAGANG'
        ? 'Magang'
        : item.category === 'BEASISWA'
        ? 'Beasiswa'
        : item.category === 'LOMBA' || item.category === 'KOMPETISI'
        ? 'Kompetisi'
        : item.category === 'MBKM'
        ? 'MBKM'
        : item.category,
    type: item.location || 'Nasional',
    location: item.location || 'Remote / Nasional',
    deadline:
      typeof item.deadline === 'string'
        ? item.deadline.slice(0, 10)
        : new Date(item.deadline).toISOString().slice(0, 10),
    stipend: item.stipendOrPrize || '',
    description: item.description,
    requirements: Array.isArray(item.requirements)
      ? item.requirements
      : typeof item.requirements === 'string'
      ? JSON.parse(item.requirements)
      : [],
    majors: Array.isArray(item.majors)
      ? item.majors.map((m: any) => m.major).filter(Boolean)
      : [],
    verified: item.trustStatus ? item.trustStatus === 'VERIFIED' : (item.isVerified ?? true),
    isVerified: item.trustStatus ? item.trustStatus === 'VERIFIED' : (item.isVerified ?? true),
    trustStatus: item.trustStatus || (item.isVerified ? 'VERIFIED' : 'PENDING_REVIEW'),
    trustReason: item.trustReason ?? null,
    targetEducation: item.targetEducation || 'KULIAH',
    officialApplyUrl: item.officialApplyUrl ?? null,
    sourceUrl: item.sourceUrl || item.officialApplyUrl || '#',
    link: item.officialApplyUrl || item.sourceUrl || '#',
    registrationUrl: item.officialApplyUrl || item.sourceUrl || '#',
  };
}
