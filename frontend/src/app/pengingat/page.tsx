'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BellRing,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  Lock,
  Pencil,
  Plus,
  Trash2,
  AlertTriangle,
  X,
} from 'lucide-react';
import { WorkspaceShell } from '@/components/WorkspaceShell';
import { AuthModal } from '@/components/AuthModal';
import { useAuth } from '@/context/AuthContext';
import { usePortalData } from '@/lib/usePortalData';
import { API_BASE_URL } from '@/lib/opportunities';
import { triggerNotificationsRefresh } from '@/lib/notifications';
import type { DeadlineReminder, ReminderSummary, ReminderType } from '@/types';

const TYPE_OPTIONS: { id: 'ALL' | ReminderType; label: string }[] = [
  { id: 'ALL', label: 'Semua' },
  { id: 'ASSIGNMENT', label: 'Tugas Dosen / Sekolah' },
  { id: 'OPPORTUNITY', label: 'Peluang' },
  { id: 'OTHER', label: 'Lainnya' },
];

function getTypeBadge(type: ReminderType) {
  switch (type) {
    case 'ASSIGNMENT':
      return {
        label: 'Tugas',
        cls: 'bg-amber-400/10 text-amber-300 border-amber-400/25',
      };
    case 'OPPORTUNITY':
      return {
        label: 'Peluang',
        cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
      };
    default:
      return {
        label: 'Lainnya',
        cls: 'bg-white/[0.06] text-zinc-300 border-white/[0.1]',
      };
  }
}

function toDatetimeLocalValue(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function formatDueWib(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)} WIB`;
}

export default function PengingatPage() {
  const { user, token, isAuthModalOpen, openAuthModal, closeAuthModal } = useAuth();
  const { bookmarkedList, applications } = usePortalData();

  const [reminders, setReminders] = useState<DeadlineReminder[]>([]);
  const [summary, setSummary] = useState<ReminderSummary>({
    total: 0,
    active: 0,
    overdue: 0,
    dueWithin24h: 0,
    completed: 0,
  });
  const [loading, setLoading] = useState(false);
  const [typeFilter, setTypeFilter] = useState<'ALL' | ReminderType>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DeadlineReminder | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [type, setType] = useState<ReminderType>('ASSIGNMENT');
  const [courseName, setCourseName] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [remindBeforeHours, setRemindBeforeHours] = useState(24);
  const [notes, setNotes] = useState('');

  const fetchReminders = useCallback(async () => {
    if (!token) return;
    const cacheKey = user?.id ? `kesempatankita_reminders_${user.id}` : null;
    if (cacheKey && typeFilter === 'ALL' && statusFilter === 'all' && typeof window !== 'undefined') {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed?.data)) setReminders(parsed.data);
          if (parsed?.summary) setSummary(parsed.summary);
        } catch {}
      }
    }
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (typeFilter !== 'ALL') params.set('type', typeFilter);
      if (statusFilter === 'active') params.set('completed', 'false');
      if (statusFilter === 'completed') params.set('completed', 'true');

      const query = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`${API_BASE_URL}/api/v1/reminders${query}`, {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('Gagal memuat daftar pengingat');
      const json = await res.json();
      const list = Array.isArray(json?.data) ? json.data : [];
      setReminders(list);
      if (json?.meta?.summary) {
        setSummary(json.meta.summary);
      }
      if (cacheKey && typeFilter === 'ALL' && statusFilter === 'all' && typeof window !== 'undefined') {
        localStorage.setItem(
          cacheKey,
          JSON.stringify({ data: list, summary: json?.meta?.summary || null })
        );
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memuat pengingat.');
    } finally {
      setLoading(false);
    }
  }, [token, user?.id, typeFilter, statusFilter]);

  useEffect(() => {
    if (token) {
      fetchReminders();
    } else {
      setReminders([]);
      setSummary({ total: 0, active: 0, overdue: 0, dueWithin24h: 0, completed: 0 });
    }
  }, [token, fetchReminders]);

  const openCreateForm = () => {
    setEditingItem(null);
    setTitle('');
    setType('ASSIGNMENT');
    setCourseName('');
    setDueAt(toDatetimeLocalValue(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()));
    setRemindBeforeHours(24);
    setNotes('');
    setErrorMsg(null);
    setIsFormOpen(true);
  };

  const openEditForm = (item: DeadlineReminder) => {
    setEditingItem(item);
    setTitle(item.title);
    setType(item.type);
    setCourseName(item.courseName || '');
    setDueAt(toDatetimeLocalValue(item.dueAt));
    setRemindBeforeHours(item.remindBeforeHours || 24);
    setNotes(item.notes || '');
    setErrorMsg(null);
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      openAuthModal();
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const parsedDue = new Date(dueAt);
      if (Number.isNaN(parsedDue.getTime())) {
        throw new Error('Tanggal & waktu tenggat tidak valid.');
      }

      const payload = {
        title: title.trim(),
        type,
        courseName: type === 'ASSIGNMENT' ? courseName.trim() || null : null,
        dueAt: parsedDue.toISOString(),
        remindBeforeHours: Number(remindBeforeHours) || 24,
        notes: notes.trim() || null,
      };

      const url = editingItem
        ? `${API_BASE_URL}/api/v1/reminders/${encodeURIComponent(editingItem.id)}`
        : `${API_BASE_URL}/api/v1/reminders`;

      const res = await fetch(url, {
        method: editingItem ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.message || 'Gagal menyimpan pengingat.');
      }

      setIsFormOpen(false);
      await fetchReminders();
      triggerNotificationsRefresh();
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan saat menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCompleted = async (item: DeadlineReminder) => {
    if (!token) return;
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/v1/reminders/${encodeURIComponent(item.id)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ isCompleted: !item.isCompleted }),
        }
      );
      if (res.ok) {
        await fetchReminders();
        triggerNotificationsRefresh();
      }
    } catch {}
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/reminders/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await fetchReminders();
        triggerNotificationsRefresh();
      }
    } catch {}
  };

  return (
    <WorkspaceShell
      bookmarkCount={bookmarkedList.length}
      trackerCount={Object.keys(applications).length}
      pageTitle="Pengingat Deadline"
      pageSubtitle="Pantau jadwal pengumpulan tugas dosen/sekolah dan tenggat peluang"
    >
      <div className="max-w-5xl mx-auto space-y-6">
        {!user ? (
          <div className="p-10 rounded-2xl card-3d border border-white/[0.08] text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-amber-400/10 border border-amber-400/25 flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5 text-amber-400" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-zinc-100">
                Masuk untuk Mengelola Pengingat Deadline
              </h2>
              <p className="text-xs text-zinc-400 max-w-md mx-auto">
                Simpan pengingat tugas kuliah dari dosen, tugas sekolah, maupun tenggat peluang
                dan terima notifikasi otomatis sebelum waktu habis.
              </p>
            </div>
            <button
              type="button"
              onClick={openAuthModal}
              className="px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs btn-3d"
            >
              Masuk / Daftar Akun
            </button>
          </div>
        ) : (
          <>
            {/* Ringkasan */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-xl card-3d border border-white/[0.08]">
                <span className="text-[11px] text-zinc-400 block">Aktif</span>
                <span className="font-mono-num text-xl font-bold text-zinc-100 mt-1 block">
                  {summary.active}
                </span>
              </div>
              <div className="p-4 rounded-xl card-3d border border-white/[0.08]">
                <span className="text-[11px] text-zinc-400 block">Dalam 24 Jam</span>
                <span className="font-mono-num text-xl font-bold text-amber-400 mt-1 block">
                  {summary.dueWithin24h}
                </span>
              </div>
              <div className="p-4 rounded-xl card-3d border border-white/[0.08]">
                <span className="text-[11px] text-zinc-400 block">Terlewat</span>
                <span className="font-mono-num text-xl font-bold text-rose-400 mt-1 block">
                  {summary.overdue}
                </span>
              </div>
              <div className="p-4 rounded-xl card-3d border border-white/[0.08]">
                <span className="text-[11px] text-zinc-400 block">Selesai</span>
                <span className="font-mono-num text-xl font-bold text-emerald-400 mt-1 block">
                  {summary.completed}
                </span>
              </div>
            </div>

            {/* Toolbar Filter & Tambah */}
            <div className="p-4 rounded-xl card-3d border border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {TYPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTypeFilter(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      typeFilter === opt.id
                        ? 'bg-zinc-100 text-zinc-950 font-semibold'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="py-2 px-3 rounded-lg bg-[#0C0D12] border border-white/[0.08] text-xs text-zinc-200 focus:outline-none focus:border-amber-400"
                >
                  <option value="all">Semua Status</option>
                  <option value="active">Belum Selesai</option>
                  <option value="completed">Sudah Selesai</option>
                </select>

                <button
                  type="button"
                  onClick={openCreateForm}
                  className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs inline-flex items-center gap-1.5 btn-3d"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Pengingat</span>
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Daftar Pengingat */}
            <div className="rounded-2xl card-3d border border-white/[0.08] divide-y divide-white/[0.06] overflow-hidden">
              {loading && reminders.length === 0 ? (
                <div className="p-10 text-center text-xs text-zinc-400">
                  Memuat daftar pengingat...
                </div>
              ) : reminders.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <CalendarClock className="w-8 h-8 text-zinc-600 mx-auto" />
                  <p className="text-sm font-semibold text-zinc-200">
                    Belum ada pengingat pada filter ini.
                  </p>
                  <p className="text-xs text-zinc-500">
                    Tambahkan deadline tugas dosen/sekolah atau klik &quot;Ingatkan Deadline&quot; di
                    halaman detail peluang.
                  </p>
                </div>
              ) : (
                reminders.map((item) => {
                  const badge = getTypeBadge(item.type);
                  const isOverdue =
                    !item.isCompleted && new Date(item.dueAt).getTime() < Date.now();
                  return (
                    <div
                      key={item.id}
                      className={`p-4 sm:p-5 flex items-start justify-between gap-4 transition-colors ${
                        item.isCompleted ? 'opacity-65 bg-[#0C0D12]/30' : 'hover:bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => handleToggleCompleted(item)}
                          className="mt-0.5 text-zinc-400 hover:text-amber-400 transition-colors flex-shrink-0"
                          title={item.isCompleted ? 'Tandai belum selesai' : 'Tandai selesai'}
                        >
                          {item.isCompleted ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>

                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-semibold uppercase tracking-wider ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                            {item.courseName && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-zinc-300 bg-white/[0.05] px-2 py-0.5 rounded">
                                <BookOpen className="w-3 h-3 text-amber-400" />
                                {item.courseName}
                              </span>
                            )}
                            {isOverdue && (
                              <span className="text-[10px] font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/25 px-2 py-0.5 rounded">
                                Terlewat
                              </span>
                            )}
                          </div>

                          <h3
                            className={`text-sm font-semibold ${
                              item.isCompleted ? 'line-through text-zinc-400' : 'text-zinc-100'
                            }`}
                          >
                            {item.title}
                          </h3>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                            <span className="inline-flex items-center gap-1 font-mono-num">
                              <Clock className="w-3.5 h-3.5 text-amber-400" />
                              {formatDueWib(item.dueAt)}
                            </span>
                            <span className="inline-flex items-center gap-1 text-zinc-500">
                              <BellRing className="w-3.5 h-3.5" />
                              Ingatkan {item.remindBeforeHours} jam sebelumnya
                            </span>
                          </div>

                          {item.notes && (
                            <p className="text-xs text-zinc-400 leading-relaxed">{item.notes}</p>
                          )}

                          {item.opportunity?.slug && (
                            <Link
                              href={`/peluang/${item.opportunity.slug}`}
                              className="inline-block text-[11px] font-medium text-amber-400 hover:underline"
                            >
                              Lihat Detail Peluang →
                            </Link>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          className="p-2 rounded-lg bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] text-zinc-400 hover:text-zinc-100 transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="p-2 rounded-lg bg-[#161922] hover:bg-rose-500/15 border border-white/[0.08] text-zinc-400 hover:text-rose-400 transition-colors"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>

      {/* Modal Tambah / Edit Pengingat */}
      {isFormOpen && (
        <div
          onClick={() => setIsFormOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl card-3d border border-white/[0.1] p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-100">
                {editingItem ? 'Edit Pengingat Deadline' : 'Tambah Pengingat Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  Judul Pengingat
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Kumpul Laporan Praktikum Basis Data"
                  className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Kategori
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as ReminderType)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-amber-400"
                  >
                    <option value="ASSIGNMENT">Tugas Dosen / Sekolah</option>
                    <option value="OPPORTUNITY">Peluang Karir / Beasiswa</option>
                    <option value="OTHER">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Ingatkan Sebelum (Jam)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    value={remindBeforeHours}
                    onChange={(e) => setRemindBeforeHours(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {type === 'ASSIGNMENT' && (
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Mata Kuliah / Mata Pelajaran
                  </label>
                  <input
                    type="text"
                    value={courseName}
                    onChange={(e) => setCourseName(e.target.value)}
                    placeholder="Contoh: Pemrograman Web Lanjut"
                    className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-amber-400"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  Tenggat Waktu (WIB)
                </label>
                <input
                  type="datetime-local"
                  required
                  value={dueAt}
                  onChange={(e) => setDueAt(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  Catatan (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Link pengumpulan, format PDF, atau detail tambahan..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#161922] hover:bg-white/[0.06] text-xs font-medium text-zinc-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-semibold btn-3d disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Buat Pengingat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isAuthModalOpen && (
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={closeAuthModal}
          onSuccess={closeAuthModal}
        />
      )}
    </WorkspaceShell>
  );
}
