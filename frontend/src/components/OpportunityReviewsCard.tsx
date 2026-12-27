'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Star, MessageSquareQuote, Send } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { API_BASE_URL } from '@/lib/opportunities';

interface ReviewItem {
  id: string;
  rating: number;
  stageReached?: string | null;
  tips: string;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    university?: string | null;
    educationLevel?: string | null;
  };
}

export const OpportunityReviewsCard: React.FC<{ slug: string }> = ({ slug }) => {
  const { user, token, openAuthModal } = useAuth();
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [meta, setMeta] = useState({ totalReviews: 0, averageRating: 0 });
  const [loading, setLoading] = useState(true);

  const [rating, setRating] = useState(5);
  const [stageReached, setStageReached] = useState('');
  const [tips, setTips] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const fetchReviews = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/v1/opportunities/${encodeURIComponent(slug)}/reviews`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        const json = await res.json();
        setReviews(Array.isArray(json?.data) ? json.data : []);
        if (json?.meta) {
          setMeta({
            totalReviews: Number(json.meta.totalReviews || 0),
            averageRating: Number(json.meta.averageRating || 0),
          });
        }
      }
    } catch {
      // Ignore network errors
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !user) {
      openAuthModal();
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/v1/opportunities/${encodeURIComponent(slug)}/reviews`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            rating,
            stageReached: stageReached.trim() || null,
            tips: tips.trim(),
          }),
        }
      );
      if (res.ok) {
        setTips('');
        setStageReached('');
        setFeedback('Ulasan & tips seleksi Anda tersimpan!');
        await fetchReviews();
      } else {
        const err = await res.json().catch(() => null);
        setFeedback(err?.message || 'Gagal menyimpan ulasan.');
      }
    } catch {
      setFeedback('Gagal terhubung ke server.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card-3d border border-white/[0.09] rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
            <MessageSquareQuote className="w-4 h-4 text-amber-400" />
            <span>Ulasan &amp; Tips Seleksi Alumni</span>
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Pengalaman peserta atau alumni yang pernah mengikuti program ini.
          </p>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#161922] border border-white/[0.08]">
          <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
          <span className="font-mono-num text-xs font-bold text-zinc-100">
            {meta.totalReviews > 0 ? meta.averageRating : '-'}
          </span>
          <span className="text-[11px] text-zinc-400">({meta.totalReviews} ulasan)</span>
        </div>
      </div>

      {/* Form Tambah / Update Ulasan */}
      <form
        onSubmit={handleSubmit}
        className="p-4 rounded-xl bg-[#161922] border border-white/[0.08] space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-zinc-400 mr-1">Penilaian:</span>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="p-0.5"
                title={`${star} Bintang`}
              >
                <Star
                  className={`w-4 h-4 ${
                    star <= rating ? 'text-amber-400 fill-amber-400' : 'text-zinc-600'
                  }`}
                />
              </button>
            ))}
          </div>

          <input
            type="text"
            value={stageReached}
            onChange={(e) => setStageReached(e.target.value)}
            placeholder="Tahap dicapai (mis. Lolos Wawancara / Alumni)"
            className="w-full sm:w-64 px-3 py-1.5 rounded-lg bg-[#0C0D12] border border-white/[0.08] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            required
            value={tips}
            onChange={(e) => setTips(e.target.value)}
            placeholder="Bagikan tips berkas, tes, atau wawancara untuk pendaftar baru..."
            className="flex-1 px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.08] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs inline-flex items-center justify-center gap-1.5 btn-3d disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{saving ? 'Menyimpan...' : 'Kirim Tips'}</span>
          </button>
        </div>

        {feedback && <p className="text-[11px] text-amber-300">{feedback}</p>}
      </form>

      {/* Daftar Ulasan */}
      {loading ? (
        <p className="text-xs text-zinc-500 text-center py-4">Memuat ulasan...</p>
      ) : reviews.length === 0 ? (
        <p className="text-xs text-zinc-500 text-center py-4">
          Belum ada ulasan untuk program ini. Jadilah yang pertama berbagi tips seleksi!
        </p>
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-4 rounded-xl bg-[#0C0D12] border border-white/[0.07] space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-zinc-100">
                    {rev.user?.name || 'Peserta'}
                  </span>
                  {rev.user?.university && (
                    <span className="text-[11px] text-zinc-500">• {rev.user.university}</span>
                  )}
                  {rev.stageReached && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-medium">
                      {rev.stageReached}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-0.5">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="w-3 h-3 text-amber-400 fill-amber-400" />
                  ))}
                </div>
              </div>

              <p className="text-xs text-zinc-300 leading-relaxed">{rev.tips}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
