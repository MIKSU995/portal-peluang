import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] bg-[#090E24] text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-[#111936] border border-blue-900/60 rounded-2xl p-6 text-center space-y-4">
        <p className="text-xs font-bold uppercase tracking-wider text-amber-400">404</p>
        <h2 className="text-lg font-bold text-white">Halaman Tidak Ditemukan</h2>
        <p className="text-xs text-blue-200/75">
          Tautan yang Anda buka tidak tersedia atau telah dipindahkan.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-block px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
