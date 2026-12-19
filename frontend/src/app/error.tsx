'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Application error:', error);
  }, [error]);

  return (
    <div className="min-h-[70vh] bg-[#090E24] text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-[#111936] border border-blue-900/60 rounded-2xl p-6 text-center space-y-4">
        <h2 className="text-lg font-bold text-white">Terjadi Kesalahan Tampilan</h2>
        <p className="text-xs text-blue-200/75 leading-relaxed">
          Halaman mengalami gangguan sementara. Silakan muat ulang atau kembali ke beranda.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={() => reset()}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs"
          >
            Muat Ulang
          </button>
          <Link
            href="/"
            className="px-4 py-2 rounded-xl bg-[#0C1329] hover:bg-blue-900/40 border border-blue-800/70 text-xs font-semibold text-slate-200"
          >
            Ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
