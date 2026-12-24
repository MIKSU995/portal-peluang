'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

interface Opportunity {
  id: string;
  title: string;
  slug: string;
  organizer: string;
  category: 'MAGANG' | 'BEASISWA' | 'KOMPETISI' | 'MBKM' | 'LOMBA';
  deadline: string;
  isVerified: boolean;
  isArchived?: boolean;
  status?: string;
}

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

const getToken = () =>
  typeof window !== 'undefined' ? localStorage.getItem('kesempatankita_token') : null;

const getScraperBadgeClass = (status: string) => {
  const normalized = status.toUpperCase();
  if (normalized === 'SUCCESS') {
    return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
  }
  if (normalized === 'ERROR' || normalized === 'FAILED' || normalized === 'UNAUTHORIZED') {
    return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
  }
  return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);

  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'VERIFIED' | 'UNVERIFIED' | 'ARCHIVED'>('ALL');
  const [scraperStatus, setScraperStatus] = useState<{
    lastRun: string;
    status: string;
    insertedCount: number;
    skippedCount: number;
  }>({
    lastRun: 'Belum ada data',
    status: 'IDLE',
    insertedCount: 0,
    skippedCount: 0,
  });

  // State Modal Tambah / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Opportunity | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    organizer: '',
    category: 'MAGANG' as Opportunity['category'],
    deadline: '',
    isVerified: false,
  });

  const fetchOpportunities = useCallback(async () => {
    try {
      setLoading(true);
      const token = getToken();
      const res = await fetch(`${API_URL}/api/v1/opportunities?limit=100&includeExpired=true`, {
        cache: 'no-store',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Gagal memuat peluang');
      const data = await res.json();
      setOpportunities(Array.isArray(data) ? data : data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchScraperStatus = useCallback(async () => {
    try {
      const token = getToken();
      const res = await fetch(`${API_URL}/api/v1/opportunities/scraper-status`, {
        cache: 'no-store',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!res.ok) {
        setScraperStatus((prev) => ({
          ...prev,
          status: res.status === 401 || res.status === 403 ? 'UNAUTHORIZED' : 'ERROR',
          lastRun:
            res.status === 401 || res.status === 403
              ? 'Sesi habis, silakan login ulang'
              : `Gagal memuat (${res.status})`,
        }));
        return;
      }

      const json = await res.json();
      if (json.data) {
        const log = json.data;
        setScraperStatus({
          lastRun: log.createdAt
            ? new Date(log.createdAt).toLocaleString('id-ID', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })
            : 'Belum ada data',
          status: log.status || 'SUCCESS',
          insertedCount: Number(log.itemsInserted) || 0,
          skippedCount: Number(log.itemsSkipped) || 0,
        });
      }
    } catch (err) {
      console.error('Gagal memuat status scraper:', err);
      setScraperStatus((prev) => ({
        ...prev,
        status: 'ERROR',
        lastRun: 'Gagal terhubung ke API',
      }));
    }
  }, []);

  // Proteksi Route: cek state AuthContext + fallback localStorage agar tidak terlempar saat refresh
  useEffect(() => {
    let activeUser = user;
    if (!activeUser && typeof window !== 'undefined') {
      const savedUserRaw = localStorage.getItem('kesempatankita_user');
      if (savedUserRaw) {
        try {
          activeUser = JSON.parse(savedUserRaw);
        } catch {
          activeUser = null;
        }
      }
    }

    const activeToken = getToken();
    if (!activeUser || activeUser.role !== 'ADMIN' || !activeToken) {
      setIsAuthorized(false);
      setAuthChecked(true);
      router.replace('/');
      return;
    }

    setIsAuthorized(true);
    setAuthChecked(true);
  }, [user, router]);

  useEffect(() => {
    if (authChecked && isAuthorized) {
      fetchOpportunities();
      fetchScraperStatus();
    }
  }, [authChecked, isAuthorized, fetchOpportunities, fetchScraperStatus]);

  // Cegah tampilan dashboard berkedip sebelum verifikasi role selesai
  if (!authChecked || !isAuthorized) {
    return (
      <div className="min-h-screen bg-[#070C1E] text-zinc-300 flex items-center justify-center">
        <p className="text-sm animate-pulse">Memverifikasi hak akses Admin...</p>
      </div>
    );
  }

  const handleToggleVerify = async (item: Opportunity) => {
    const token = getToken();
    try {
      const res = await fetch(`${API_URL}/api/v1/opportunities/${item.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ isVerified: !item.isVerified }),
      });
      if (res.ok) {
        setOpportunities((prev) =>
          prev.map((opp) => (opp.id === item.id ? { ...opp, isVerified: !opp.isVerified } : opp))
        );
      } else {
        const errData = await res.json().catch(() => null);
        alert(errData?.message || `Gagal memperbarui verifikasi (HTTP ${res.status}).`);
      }
    } catch (err) {
      console.error('Gagal update verifikasi:', err);
      alert('Terjadi kesalahan jaringan saat memperbarui verifikasi.');
    }
  };

  const handleArchive = async (item: Opportunity) => {
    const actionLabel = item.isArchived ? 'Pulihkan' : 'Arsipkan';
    if (!confirm(`${actionLabel} peluang "${item.title}"?`)) return;
    const token = getToken();
    try {
      const res = await fetch(`${API_URL}/api/v1/opportunities/${item.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ isArchived: !item.isArchived }),
      });
      if (res.ok) {
        setOpportunities((prev) =>
          prev.map((opp) => (opp.id === item.id ? { ...opp, isArchived: !opp.isArchived } : opp))
        );
      } else {
        const errData = await res.json().catch(() => null);
        alert(errData?.message || `Gagal ${actionLabel.toLowerCase()} peluang (HTTP ${res.status}).`);
      }
    } catch (err) {
      console.error('Gagal mengarsipkan:', err);
      alert(`Terjadi kesalahan jaringan saat ${actionLabel.toLowerCase()} peluang.`);
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setFormData({
      title: '',
      organizer: '',
      category: 'MAGANG',
      deadline: '',
      isVerified: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item: Opportunity) => {
    setEditingItem(item);
    setFormData({
      title: item.title,
      organizer: item.organizer,
      category: item.category,
      deadline: item.deadline ? item.deadline.slice(0, 10) : '',
      isVerified: item.isVerified,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    const method = editingItem ? 'PATCH' : 'POST';
    const url = editingItem
      ? `${API_URL}/api/v1/opportunities/${editingItem.id}`
      : `${API_URL}/api/v1/opportunities`;

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        setIsModalOpen(false);
        fetchOpportunities();
      } else {
        const errData = await res.json().catch(() => null);
        alert(errData?.message || `Gagal menyimpan data (HTTP ${res.status}). Pastikan sudah login sebagai Admin.`);
      }
    } catch (err) {
      console.error(err);
      alert('Terjadi kesalahan jaringan saat menyimpan data.');
    }
  };

  const filteredList = opportunities.filter((item) => {
    const matchSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.organizer.toLowerCase().includes(search.toLowerCase());
    if (!matchSearch) return false;
    if (filterStatus === 'VERIFIED') return item.isVerified && !item.isArchived;
    if (filterStatus === 'UNVERIFIED') return !item.isVerified && !item.isArchived;
    if (filterStatus === 'ARCHIVED') return Boolean(item.isArchived);
    return true;
  });

  const totalVerified = opportunities.filter((o) => o.isVerified).length;
  const totalArchived = opportunities.filter((o) => o.isArchived).length;

  return (
    <div className="min-h-screen bg-[#070C1E] text-zinc-100 p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-xs font-semibold tracking-wider text-amber-400 uppercase">
              Panel Kontrol Admin
            </p>
            <h1 className="text-2xl font-bold tracking-tight mt-1">
              Manajemen Peluang & Scraper
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Kelola kurasi data, badge Terverifikasi, arsip, dan status sinkronisasi scraper otomatis.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="px-4 py-2 rounded-lg border border-white/10 text-sm text-zinc-300 hover:bg-white/5 transition"
            >
              ← Kembali ke Beranda
            </Link>
            <button
              onClick={openCreateModal}
              className="px-4 py-2 rounded-lg bg-amber-400 text-zinc-950 font-semibold text-sm hover:bg-amber-300 transition"
            >
              + Tambah Peluang
            </button>
          </div>
        </div>

        {/* Kartu Ringkasan & Status Scraper */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-slate-900/70 border border-white/10 rounded-xl p-4">
            <p className="text-xs text-zinc-400">Total Peluang</p>
            <p className="text-2xl font-bold mt-1">{opportunities.length}</p>
          </div>
          <div className="bg-slate-900/70 border border-white/10 rounded-xl p-4">
            <p className="text-xs text-zinc-400">Terverifikasi</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1">{totalVerified}</p>
          </div>
          <div className="bg-slate-900/70 border border-white/10 rounded-xl p-4">
            <p className="text-xs text-zinc-400">Diarsipkan</p>
            <p className="text-2xl font-bold text-zinc-400 mt-1">{totalArchived}</p>
          </div>
          <div className="bg-slate-900/70 border border-amber-400/20 rounded-xl p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <p className="text-xs text-amber-400 font-medium">Status Scraper</p>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full border ${getScraperBadgeClass(
                  scraperStatus.status
                )}`}
              >
                {scraperStatus.status}
              </span>
            </div>
            <div className="mt-2 space-y-0.5">
              <p className="text-xs text-zinc-400">
                Terakhir jalan: <span className="text-zinc-200">{scraperStatus.lastRun}</span>
              </p>
              <p className="text-[11px] text-zinc-500">
                Masuk: {scraperStatus.insertedCount} • Duplikat: {scraperStatus.skippedCount}
              </p>
            </div>
          </div>
        </div>

        {/* Filter & Search */}
        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul atau penyelenggara..."
            className="w-full sm:w-80 px-4 py-2 rounded-lg bg-slate-900 border border-white/10 text-sm focus:outline-none focus:border-amber-400"
          />
          <div className="flex items-center gap-2 flex-wrap">
            {(['ALL', 'VERIFIED', 'UNVERIFIED', 'ARCHIVED'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilterStatus(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                  filterStatus === tab
                    ? 'bg-amber-400/15 text-amber-400 border-amber-400/40'
                    : 'bg-slate-900 text-zinc-400 border-white/10 hover:text-white'
                }`}
              >
                {tab === 'ALL' && 'Semua'}
                {tab === 'VERIFIED' && 'Terverifikasi'}
                {tab === 'UNVERIFIED' && 'Belum Verifikasi'}
                {tab === 'ARCHIVED' && 'Arsip'}
              </button>
            ))}
          </div>
        </div>

        {/* Tabel Peluang */}
        <div className="bg-slate-900/60 border border-white/10 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-900 text-zinc-400 text-xs uppercase border-b border-white/10">
                <tr>
                  <th className="px-4 py-3">Judul & Penyelenggara</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Tenggat</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-zinc-400">
                      Memuat data peluang...
                    </td>
                  </tr>
                ) : filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-zinc-400">
                      Tidak ada peluang yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  filteredList.map((item) => (
                    <tr key={item.id} className="hover:bg-white/[0.02] transition">
                      <td className="px-4 py-3">
                        <p className="font-medium text-zinc-100">{item.title}</p>
                        <p className="text-xs text-zinc-400">{item.organizer}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 text-[11px] font-semibold rounded bg-white/5 text-amber-400 border border-white/10">
                          {item.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-zinc-300 text-xs">
                        {item.deadline ? new Date(item.deadline).toLocaleDateString('id-ID') : '-'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {item.isVerified ? (
                            <span className="px-2 py-0.5 text-[11px] rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                              Terverifikasi
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 text-[11px] rounded-full bg-zinc-500/15 text-zinc-400 border border-white/10">
                              Pending
                            </span>
                          )}
                          {item.isArchived && (
                            <span className="px-2 py-0.5 text-[11px] rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30">
                              Arsip
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => handleToggleVerify(item)}
                          className="text-xs px-2.5 py-1 rounded border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 transition"
                        >
                          {item.isVerified ? 'Batal Verifikasi' : 'Verifikasi'}
                        </button>
                        <button
                          onClick={() => openEditModal(item)}
                          className="text-xs px-2.5 py-1 rounded border border-white/10 text-zinc-200 hover:bg-white/5 transition"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleArchive(item)}
                          className="text-xs px-2.5 py-1 rounded border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 transition"
                        >
                          {item.isArchived ? 'Pulihkan' : 'Arsipkan'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal Tambah / Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg bg-slate-900 border border-white/10 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-bold">
              {editingItem ? 'Edit Peluang' : 'Tambah Peluang Baru'}
            </h2>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Judul Peluang</label>
              <input
                required
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Penyelenggara</label>
              <input
                required
                type="text"
                value={formData.organizer}
                onChange={(e) => setFormData({ ...formData, organizer: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Kategori</label>
                <select
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value as Opportunity['category'] })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm"
                >
                  <option value="MAGANG">Magang</option>
                  <option value="BEASISWA">Beasiswa</option>
                  <option value="LOMBA">Lomba</option>
                  <option value="KOMPETISI">Kompetisi</option>
                  <option value="MBKM">MBKM</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Tenggat Waktu</label>
                <input
                  required
                  type="date"
                  value={formData.deadline}
                  onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-sm"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-zinc-300 pt-1">
              <input
                type="checkbox"
                checked={formData.isVerified}
                onChange={(e) => setFormData({ ...formData, isVerified: e.target.checked })}
                className="rounded border-white/20"
              />
              Tandai sebagai Terverifikasi
            </label>
            <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-lg text-sm border border-white/10 text-zinc-300 hover:bg-white/5"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-sm bg-amber-400 text-zinc-950 font-semibold hover:bg-amber-300"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}