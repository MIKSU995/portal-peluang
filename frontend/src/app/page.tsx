'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Search, Bookmark, CheckCircle2,
  Flame, ArrowLeft, ArrowRight,
  GraduationCap, ShieldCheck, Layers, Sparkles, X,
  ClipboardList, Users
} from 'lucide-react';
import { AuthModal } from '@/components/AuthModal';
import { OpportunityModal } from '@/components/OpportunityModal';
import { OpportunityCard } from '@/components/OpportunityCard';
import {
  ApplicationTrackerPanel,
  TrackedApplication,
  TrackerStatus,
} from '@/components/ApplicationTrackerPanel';
import { TeamFinderPanel } from '@/components/TeamFinderPanel';
import { useAuth } from '@/context/AuthContext';

export interface MajorItem {
  id: string;
  name: string;
  category: string;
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
  isBookmarked?: boolean;
  link: string;
  registrationUrl: string;
}

const SAMPLE_OPPORTUNITIES: OpportunityItem[] = [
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
    description: 'Ruang informasi peluang beasiswa dan program pascasarjana internasional di Columbia University School of Professional Studies. Ditujukan bagi mahasiswa tingkat akhir maupun lulusan yang mempersiapkan studi lanjut ke luar negeri.',
    requirements: [
      'Lulusan S1/D4 atau mahasiswa tingkat akhir dengan transkrip akademik baik',
      'Memiliki sertifikat kemampuan bahasa Inggris (TOEFL/IELTS) yang masih berlaku',
      'Melampirkan esai tujuan studi, CV, dan surat rekomendasi akademik',
    ],
    verified: true,
    isVerified: true,
    link: 'https://sps.columbia.edu/landing/sps-brand?utm_campaign=nn-fy2627-brand&utm_source=google&utm_medium=cpc&utm_content=1060554&agency_id=1060554&utm_term=scholarship%20program&campaign_id=24056174310&gad_source=1&gad_campaignid=24056174310&gbraid=0AAAAAphqpw_52WGl0EEB4YIPVAZvUTYQi&gclid=Cj0KCQiA0JPZBhDlARIsABD51_G4i_IwvHNlq7qEMdX9m7maGIASH9UU1Qqg5VZx10sJuFlGJGIAZKEaAnKHEALw_wcB',
    registrationUrl: 'https://sps.columbia.edu/landing/sps-brand?utm_campaign=nn-fy2627-brand&utm_source=google&utm_medium=cpc&utm_content=1060554&agency_id=1060554&utm_term=scholarship%20program&campaign_id=24056174310&gad_source=1&gad_campaignid=24056174310&gbraid=0AAAAAphqpw_52WGl0EEB4YIPVAZvUTYQi&gclid=Cj0KCQiA0JPZBhDlARIsABD51_G4i_IwvHNlq7qEMdX9m7maGIASH9UU1Qqg5VZx10sJuFlGJGIAZKEaAnKHEALw_wcB',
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
    description: 'Ruang informasi ajang pendanaan dan kompetisi proposal kreativitas ilmiah mahasiswa tingkat nasional (PKM) menuju PIMNAS. Informasi resmi dan pengajuan proposal mengacu pada portal SIMBELMAWA Kemdiktisaintek.',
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
    description: 'Portal magang terpadu di berbagai perusahaan BUMN Indonesia untuk mahasiswa aktif dan fresh graduate guna merasakan pengalaman kerja nyata di ekosistem BUMN.',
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
    description: 'Portal informasi resmi program Merdeka Belajar Kampus Merdeka (MBKM) Kemdiktisaintek, mencakup panduan Magang dan Studi Independen serta mekanisme pengakuan SKS bagi mahasiswa aktif.',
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
    description: 'Program beasiswa prestasi bagi mahasiswa S1/D4 semester 4 di PTN/PTS mitra, lengkap dengan pelatihan soft skills Nation Building, Character Building, dan Leadership.',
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
    description: 'Ruang informasi kompetisi TIK antar mahasiswa se-Indonesia (Pemrograman, Cyber Security, Data Mining, UX Design, IoT, dan Perangkat Lunak). Informasi resmi dikelola oleh Pusat Prestasi Nasional.',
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
    description: 'Ruang informasi peluang magang dan pengembangan talenta muda di ekosistem GoTo Group untuk mahasiswa bidang Engineering, Product, Data, dan Bisnis. Pendaftaran dan lowongan resmi tersedia melalui portal karir GoTo.',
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
    description: 'Ruang informasi program pengembangan talenta digital nasional (Cloud Computing, AI, Cyber Security, Data Science) dari Kementerian Komunikasi dan Digital RI. Pantau pengumuman resmi pada portal Komdigi.',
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
    description: 'Ruang informasi beasiswa pemerintah bagi mahasiswa berprestasi akademik maupun non-akademik tingkat nasional/internasional untuk jenjang S1, S2, dan S3.',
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

const CATEGORIES = [
  { id: 'Semua', label: 'Semua Peluang' },
  { id: 'Magang', label: 'Magang Kerja' },
  { id: 'Beasiswa', label: 'Beasiswa' },
  { id: 'Kompetisi', label: 'Kompetisi / Lomba' },
  { id: 'MBKM', label: 'MBKM Kemdikbud' },
];

export default function Home() {
  const { isAuthModalOpen, openAuthModal, closeAuthModal, token, user } = useAuth();
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>(SAMPLE_OPPORTUNITIES);
  const [majors, setMajors] = useState<MajorItem[]>([]);
  const [selectedMajorId, setSelectedMajorId] = useState('ALL');
  const [viewMode, setViewMode] = useState<'opportunities' | 'tracker' | 'teams'>('opportunities');
  const [teamFilterOppId, setTeamFilterOppId] = useState('ALL');
  const [applications, setApplications] = useState<Record<string, TrackedApplication>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedSort, setSelectedSort] = useState<'deadline_asc' | 'popular' | 'newest'>('deadline_asc');
  const [isVerifiedOnly, setIsVerifiedOnly] = useState(false);
  const [isBookmarkOnly, setIsBookmarkOnly] = useState(false);
  const [selectedOpportunity, setSelectedOpportunity] = useState<OpportunityItem | null>(null);
  const [bookmarkedList, setBookmarkedList] = useState<OpportunityItem[]>([]);
  const [isLoadingBackend, setIsLoadingBackend] = useState(false);

  // 1. Sinkronisasi Bookmarks & Event Navigasi dari Header
  useEffect(() => {
    const saved = localStorage.getItem('kesempatankita_bookmarks');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setBookmarkedList(parsed);
      } catch (e) {}
    }

    // Bersihkan kunci tracker global lama agar tidak tercampur antar akun
    localStorage.removeItem('kesempatankita_applications');

    const handleSelectCat = (e: Event) => {
      const cat = (e as CustomEvent<string>).detail;
      if (cat) {
        setSelectedCategory(cat);
        setIsBookmarkOnly(false);
        setViewMode('opportunities');
      }
    };
    const handleToggleBm = () => {
      setViewMode('opportunities');
      setIsBookmarkOnly((prev) => !prev);
    };
    const handleSwitchView = (e: Event) => {
      const mode = (e as CustomEvent<'opportunities' | 'tracker' | 'teams'>).detail;
      if (mode) setViewMode(mode);
    };
    const handleLogoutEvent = () => {
      setApplications({});
      setViewMode('opportunities');
    };

    window.addEventListener('kesempatankita:select-category', handleSelectCat);
    window.addEventListener('kesempatankita:toggle-bookmarks', handleToggleBm);
    window.addEventListener('kesempatankita:switch-view', handleSwitchView);
    window.addEventListener('kesempatankita:logout', handleLogoutEvent);
    return () => {
      window.removeEventListener('kesempatankita:select-category', handleSelectCat);
      window.removeEventListener('kesempatankita:toggle-bookmarks', handleToggleBm);
      window.removeEventListener('kesempatankita:switch-view', handleSwitchView);
      window.removeEventListener('kesempatankita:logout', handleLogoutEvent);
    };
  }, []);

  // 1b. Sinkronisasi Applications per Akun (Reset ke 0 saat Logout)
  useEffect(() => {
    if (!user?.id) {
      setApplications({});
      return;
    }

    const storageKey = `kesempatankita_applications_${user.id}`;
    const savedUserApps = localStorage.getItem(storageKey);
    if (savedUserApps) {
      try {
        const parsed = JSON.parse(savedUserApps);
        if (parsed && typeof parsed === 'object') {
          setApplications(parsed);
        } else {
          setApplications({});
        }
      } catch {
        setApplications({});
      }
    } else {
      setApplications({});
    }

    let isMounted = true;
    fetch(`http://localhost:5000/api/v1/applications?userId=${encodeURIComponent(user.id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!isMounted || !data || typeof data !== 'object') return;
        setApplications(data);
        localStorage.setItem(storageKey, JSON.stringify(data));
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  // 2. Fetch Data Peluang Aktif & Daftar Jurusan dari Backend API
  useEffect(() => {
    let isMounted = true;
    async function fetchOpportunities() {
      setIsLoadingBackend(true);
      try {
        const [oppRes, majorRes] = await Promise.all([
          fetch('http://localhost:5000/api/v1/opportunities?limit=50', {
            headers: { Accept: 'application/json' },
          }),
          fetch('http://localhost:5000/api/v1/opportunities/majors', {
            headers: { Accept: 'application/json' },
          }).catch(() => null),
        ]);

        if (majorRes && majorRes.ok) {
          const majorJson = await majorRes.json();
          if (isMounted && Array.isArray(majorJson.data)) {
            setMajors(majorJson.data);
          }
        }

        if (!oppRes.ok) throw new Error('Backend offline');
        const json = await oppRes.json();
        if (isMounted && json.data && Array.isArray(json.data) && json.data.length > 0) {
          const mapped: OpportunityItem[] = json.data
            .filter((item: any) => new Date(item.deadline).getTime() >= Date.now())
            .map((item: any) => ({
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
              verified: item.isVerified ?? true,
              isVerified: item.isVerified ?? true,
              link: item.sourceUrl || '#',
              registrationUrl: item.sourceUrl || '#',
            }));
          if (mapped.length > 0) {
            setOpportunities(mapped);
          }
        }
      } catch (err) {
        console.log('Menggunakan data terverifikasi lokal:', err);
      } finally {
        if (isMounted) setIsLoadingBackend(false);
      }
    }
    fetchOpportunities();
    return () => {
      isMounted = false;
    };
  }, []);

  // 3. Handler Toggle Bookmark
  const handleToggleBookmark = async (item: OpportunityItem) => {
    const exists = bookmarkedList.some((b) => b.id === item.id);
    const updated = exists
      ? bookmarkedList.filter((b) => b.id !== item.id)
      : [...bookmarkedList, item];
    setBookmarkedList(updated);
    localStorage.setItem('kesempatankita_bookmarks', JSON.stringify(updated));
    window.dispatchEvent(new Event('storage'));

    if (token) {
      try {
        await fetch('http://localhost:5000/api/v1/bookmarks/toggle', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ opportunityId: item.id }),
        });
      } catch (e) {}
    }
  };

  // 3b. Handler Pelacak Lamaran (Wajib Login, Per Akun + Backend Sync)
  const handleUpdateApplication = async (
    opportunityId: string,
    status: TrackerStatus,
    notes?: string
  ) => {
    if (!user?.id) {
      openAuthModal();
      return;
    }

    const updatedMap: Record<string, TrackedApplication> = {
      ...applications,
      [opportunityId]: {
        opportunityId,
        status,
        notes,
        updatedAt: new Date().toISOString(),
      },
    };
    setApplications(updatedMap);
    localStorage.setItem(`kesempatankita_applications_${user.id}`, JSON.stringify(updatedMap));

    try {
      await fetch('http://localhost:5000/api/v1/applications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, opportunityId, status, notes }),
      });
    } catch (e) {}
  };

  const handleRemoveApplication = async (opportunityId: string) => {
    if (!user?.id) {
      openAuthModal();
      return;
    }

    const updatedMap = { ...applications };
    delete updatedMap[opportunityId];
    setApplications(updatedMap);
    localStorage.setItem(`kesempatankita_applications_${user.id}`, JSON.stringify(updatedMap));

    try {
      await fetch(
        `http://localhost:5000/api/v1/applications/${encodeURIComponent(opportunityId)}?userId=${encodeURIComponent(user.id)}`,
        { method: 'DELETE' }
      );
    } catch (e) {}
  };

  // 4. Filter & Sort Logic
  const filteredOpportunities = useMemo(() => {
    return opportunities
      .filter((item) => {
        if (isBookmarkOnly && !bookmarkedList.some((b) => b.id === item.id)) return false;
        if (isVerifiedOnly && !item.verified && !item.isVerified) return false;
        if (selectedCategory !== 'Semua') {
          if (item.category.toLowerCase() !== selectedCategory.toLowerCase()) return false;
        }
        if (selectedMajorId !== 'ALL' && item.majors && item.majors.length > 0) {
          const matchesMajor = item.majors.some(
            (m) => m.id === selectedMajorId || m.name.includes('Semua Jurusan')
          );
          if (!matchesMajor) return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchTitle = item.title.toLowerCase().includes(q);
          const matchCompany = (item.company || item.organizer).toLowerCase().includes(q);
          const matchDesc = item.description.toLowerCase().includes(q);
          if (!matchTitle && !matchCompany && !matchDesc) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (selectedSort === 'deadline_asc') {
          return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
        }
        return a.title.localeCompare(b.title);
      });
  }, [opportunities, searchQuery, selectedCategory, selectedMajorId, selectedSort, isVerifiedOnly, isBookmarkOnly, bookmarkedList]);

  const urgentCount = useMemo(() => {
    return opportunities.filter((o) => {
      const d = Math.ceil((new Date(o.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      return d > 0 && d <= 3;
    }).length;
  }, [opportunities]);

  return (
    <div className="min-h-screen bg-[#090E24] text-slate-100 pb-20">
      
      {/* ─── Hero Banner Utama (Paduan Royal Academic Blue + Deep Navy + Gold) ─── */}
      <section className="relative overflow-hidden border-b border-blue-900/50 bg-gradient-to-br from-[#0F2359] via-[#132968] to-[#090E24]">
        {/* Latar Glow Halus */}
        <div className="pointer-events-none absolute -top-24 right-0 w-[440px] h-[440px] rounded-full bg-amber-400/10 blur-3xl" />
        <div className="pointer-events-none absolute top-10 -left-24 w-[380px] h-[380px] rounded-full bg-blue-500/15 blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            
            {/* Kolom Kiri: Headline, Deskripsi & Pencarian */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-xs font-semibold">
                <GraduationCap className="w-4 h-4 text-amber-400" />
                <span>Portal Karir & Prestasi Mahasiswa Terverifikasi</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold text-white leading-[1.2] tracking-normal">
                Temukan Peluang Terbaik untuk{' '}
                <span className="text-amber-400">Masa Depan Karirmu</span>
              </h1>

              <p className="text-sm sm:text-base text-blue-100/85 max-w-xl leading-relaxed font-normal">
                Ruang informasi terpusat untuk menemukan peluang magang, beasiswa pendidikan, kompetisi nasional, dan program MBKM langsung dari portal resmi penyelenggara.
              </p>

              {/* Kotak Pencarian */}
              <div className="pt-1 max-w-xl">
                <div className="flex flex-col sm:flex-row items-stretch gap-2 p-2 bg-[#0C1329]/95 border border-blue-800/70 rounded-2xl shadow-xl focus-within:border-amber-400/70 focus-within:ring-2 focus-within:ring-amber-400/20 transition-all">
                  <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-300/70" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari magang GoTo, beasiswa, lomba PKM, MBKM..."
                      className="w-full pl-10 pr-8 py-2.5 bg-transparent text-sm text-white placeholder:text-blue-200/50 focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-blue-200/70 hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      const el = document.getElementById('daftar-peluang');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="px-6 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm"
                  >
                    <span>Cari Peluang</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Kolom Kanan: Panel Ringkasan Terstruktur */}
            <div className="lg:col-span-5">
              <div className="bg-[#0C1329]/90 border border-blue-800/60 rounded-2xl p-6 shadow-2xl space-y-5 backdrop-blur-md">
                <div className="flex items-center justify-between border-b border-blue-900/60 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-blue-200/70">
                      Ringkasan Portal
                    </p>
                    <h2 className="text-base font-bold text-white mt-0.5">
                      Sumber Valid & Kuota Aktif
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Tersinkron
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 rounded-xl bg-[#111936] border border-blue-900/50">
                    <p className="text-2xl font-bold text-white">{opportunities.length}</p>
                    <p className="text-xs text-blue-200/75 mt-1">Peluang Aktif</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#111936] border border-blue-900/50">
                    <p className="text-2xl font-bold text-amber-400">100%</p>
                    <p className="text-xs text-blue-200/75 mt-1">Sumber Resmi</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#111936] border border-blue-900/50">
                    <p className="text-2xl font-bold text-white">20 SKS</p>
                    <p className="text-xs text-blue-200/75 mt-1">Konversi MBKM</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#111936] border border-blue-900/50">
                    <p className="text-2xl font-bold text-white">2027</p>
                    <p className="text-xs text-blue-200/75 mt-1">Periode Terbuka</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 text-xs text-blue-200/80">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-amber-400" />
                    Tervalidasi dari portal resmi
                  </span>
                  <button
                    onClick={() => {
                      const el = document.getElementById('daftar-peluang');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1"
                  >
                    <span>Lihat Daftar</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ─── Konten Utama & Navigasi Filter ─── */}
      <section id="daftar-peluang" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        
        {/* Banner Alert jika ada Peluang Mendesak (H-3) */}
        {urgentCount > 0 && !isBookmarkOnly && (
          <div className="mb-6 p-4 rounded-2xl bg-red-950/40 border border-red-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-200">
            <div className="flex items-center gap-2.5">
              <span className="p-1.5 rounded-lg bg-red-600 text-white flex-shrink-0 animate-pulse">
                <Flame className="w-4 h-4 fill-current" />
              </span>
              <span>
                <strong>Perhatian:</strong> Terdapat <strong className="text-white">{urgentCount} peluang</strong> yang akan ditutup pendaftarannya dalam 3 hari ke depan!
              </span>
            </div>
            <button
              onClick={() => setSelectedSort('deadline_asc')}
              className="font-semibold text-red-400 hover:text-red-300 underline flex-shrink-0"
            >
              Lihat Tenggat Terdekat
            </button>
          </div>
        )}

        {/* Banner Filter Bookmark Aktif */}
        {isBookmarkOnly && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-950/40 border border-emerald-800/70 flex items-center justify-between gap-3 text-xs text-emerald-200">
            <div className="flex items-center gap-2.5">
              <Bookmark className="w-4 h-4 text-emerald-400 fill-current" />
              <span>
                Menampilkan <strong className="text-white">{filteredOpportunities.length} peluang</strong> yang Anda simpan di Bookmark.
              </span>
            </div>
            <button
              onClick={() => setIsBookmarkOnly(false)}
              className="font-semibold text-emerald-400 hover:text-emerald-300 underline flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Lihat Semua Peluang
            </button>
          </div>
        )}

        {/* Baris Switcher Fitur Utama (Peluang, Lamaran Saya, Cari Tim) */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setViewMode('opportunities')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border ${
                viewMode === 'opportunities'
                  ? 'bg-amber-400 text-slate-950 border-amber-400 shadow-sm'
                  : 'bg-[#111936] text-blue-100 border-blue-900/50 hover:bg-blue-900/40'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Daftar Peluang</span>
            </button>

            <button
              onClick={() => setViewMode('tracker')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border ${
                viewMode === 'tracker'
                  ? 'bg-amber-400 text-slate-950 border-amber-400 shadow-sm'
                  : 'bg-[#111936] text-blue-100 border-blue-900/50 hover:bg-blue-900/40'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              <span>Lamaran Saya ({Object.keys(applications).length})</span>
            </button>

            <button
              onClick={() => {
                setTeamFilterOppId('ALL');
                setViewMode('teams');
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border ${
                viewMode === 'teams'
                  ? 'bg-amber-400 text-slate-950 border-amber-400 shadow-sm'
                  : 'bg-[#111936] text-blue-100 border-blue-900/50 hover:bg-blue-900/40'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Cari Tim Lomba</span>
            </button>
          </div>
        </div>

        {viewMode === 'tracker' ? (
          <ApplicationTrackerPanel
            opportunities={opportunities}
            applications={applications}
            onUpdateStatus={handleUpdateApplication}
            onRemove={handleRemoveApplication}
            onOpenDetails={(opp) => setSelectedOpportunity(opp)}
            onBackToAll={() => setViewMode('opportunities')}
          />
        ) : viewMode === 'teams' ? (
          <TeamFinderPanel
            opportunities={opportunities}
            initialOpportunityId={teamFilterOppId}
            onBackToAll={() => setViewMode('opportunities')}
          />
        ) : (
        <>
        {/* Tab Kategori & Filter Tambahan */}
        <div className="bg-[#111936] rounded-2xl border border-blue-900/50 p-4 sm:p-5 shadow-lg mb-8 space-y-4">
          
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-amber-400 text-slate-950 font-bold shadow-sm'
                      : 'bg-[#0C1329] text-blue-100/80 border border-blue-900/50 hover:bg-blue-900/40 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              {/* Filter Jurusan */}
              {majors.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-slate-400 font-medium">Jurusan:</span>
                  <select
                    value={selectedMajorId}
                    onChange={(e) => setSelectedMajorId(e.target.value)}
                    className="py-1.5 px-3 bg-[#0C1329] border border-blue-900/60 rounded-lg text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-amber-400/60 max-w-[200px]"
                  >
                    <option value="ALL">Semua Jurusan</option>
                    {majors.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-2">
                <span className="text-slate-400 font-medium">Urutkan:</span>
                <select
                  value={selectedSort}
                  onChange={(e) => setSelectedSort(e.target.value as any)}
                  className="py-1.5 px-3 bg-[#0C1329] border border-blue-900/60 rounded-lg text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-amber-400/60"
                >
                  <option value="deadline_asc">Batas Waktu Terdekat</option>
                  <option value="newest">Terbit Terbaru</option>
                  <option value="popular">Paling Banyak Dilihat</option>
                </select>
              </div>

              <label className="flex items-center gap-2 px-3 py-1.5 bg-[#0C1329] border border-blue-900/60 rounded-lg cursor-pointer hover:bg-blue-900/30 transition-colors">
                <input
                  type="checkbox"
                  checked={isVerifiedOnly}
                  onChange={(e) => setIsVerifiedOnly(e.target.checked)}
                  className="w-3.5 h-3.5 accent-amber-400 rounded cursor-pointer"
                />
                <span className="font-semibold text-slate-300 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Hanya Sumber Resmi
                </span>
              </label>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-slate-400">
                Menampilkan <strong className="text-white">{filteredOpportunities.length}</strong> peluang aktif
              </span>

              {(selectedCategory !== 'Semua' || selectedMajorId !== 'ALL' || searchQuery || isVerifiedOnly || isBookmarkOnly) && (
                <button
                  onClick={() => {
                    setSelectedCategory('Semua');
                    setSelectedMajorId('ALL');
                    setSearchQuery('');
                    setIsVerifiedOnly(false);
                    setIsBookmarkOnly(false);
                  }}
                  className="text-red-400 hover:text-red-300 font-semibold underline"
                >
                  Reset Filter
                </button>
              )}
            </div>
          </div>

        </div>

        {/* ─── Grid Kartu Peluang ─── */}
        {filteredOpportunities.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredOpportunities.map((item) => {
              const isSaved = bookmarkedList.some((b) => b.id === item.id);
              return (
                <OpportunityCard
                  key={item.id}
                  opportunity={item}
                  isBookmarked={isSaved}
                  onBookmarkToggle={handleToggleBookmark}
                  onOpenDetails={(opp) => setSelectedOpportunity(opp)}
                />
              );
            })}
          </div>
        ) : (
          <div className="bg-[#111936] rounded-3xl border border-blue-900/50 p-12 text-center max-w-md mx-auto shadow-lg my-6">
            <div className="w-12 h-12 rounded-2xl bg-[#0C1329] text-slate-500 flex items-center justify-center mx-auto mb-3 border border-blue-900/50">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">
              Tidak Ada Peluang Ditemukan
            </h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Coba gunakan kata kunci pencarian yang berbeda atau sesuaikan filter kategori Anda.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('Semua');
                setSelectedMajorId('ALL');
                setSearchQuery('');
                setIsVerifiedOnly(false);
                setIsBookmarkOnly(false);
              }}
              className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-bold transition-colors"
            >
              Reset Semua Filter
            </button>
          </div>
        )}
        </>
        )}

      </section>

      {/* ─── Modal Detail Peluang ─── */}
      {selectedOpportunity && (
        <OpportunityModal
          opportunity={selectedOpportunity}
          onClose={() => setSelectedOpportunity(null)}
          isBookmarked={bookmarkedList.some((b) => b.id === selectedOpportunity.id)}
          onToggleBookmark={handleToggleBookmark}
          trackedApplication={applications[selectedOpportunity.id]}
          onUpdateApplication={handleUpdateApplication}
          onFindTeam={(oppId) => {
            setTeamFilterOppId(oppId);
            setViewMode('teams');
          }}
        />
      )}

      {/* ─── Modal Autentikasi ─── */}
      {isAuthModalOpen && (
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={closeAuthModal}
          onSuccess={closeAuthModal}
        />
      )}

      {/* ─── Footer ─── */}
      <footer className="mt-20 border-t border-slate-800 bg-[#0B0F19] py-8 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-1">
          <p className="font-semibold text-slate-300">
            © 2026 KesempatanKita — Platform Agregator Peluang Karir Mahasiswa Indonesia
          </p>
          <p className="text-slate-500">
            Terintegrasi dengan informasi resmi Magang Industri, Beasiswa Prestasi, Kompetisi Nasional, dan MBKM Kemdikbudristek.
          </p>
        </div>
      </footer>

    </div>
  );
}
