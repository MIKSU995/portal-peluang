import Image from 'next/image';
import { Wrench, MessageCircle, Mail, Instagram } from 'lucide-react';

const IS_MAINTENANCE_MODE = true;

export function MaintenanceBanner() {
  if (!IS_MAINTENANCE_MODE && process.env.NEXT_PUBLIC_SHOW_MAINTENANCE_BANNER !== 'true') {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[100] bg-[#0C0D12] text-zinc-100 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-md card-3d border border-white/[0.1] rounded-2xl p-6 sm:p-8 text-center space-y-5 shadow-2xl">
        <div className="flex items-center justify-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#161922] border border-white/[0.1] p-1.5 flex items-center justify-center">
            <Image
              src="/kesempatankita-icon.png"
              alt="KesempatanKita"
              width={32}
              height={32}
              className="w-full h-full object-contain"
            />
          </div>
          <span className="text-base font-bold tracking-tight text-zinc-100">
            Kesempatan<span className="text-amber-400">Kita</span>
          </span>
        </div>

        <div className="w-12 h-12 rounded-xl bg-amber-400/10 border border-amber-400/25 text-amber-400 flex items-center justify-center mx-auto">
          <Wrench className="w-5 h-5" />
        </div>

        <div className="space-y-2">
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-[11px] font-semibold text-amber-300">
            Pemeliharaan Sistem
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-100">
            Website Sedang Dalam Maintenance
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
            Kami sedang melakukan pembaruan sistem dan sinkronisasi data untuk kenyamanan Anda.
            Untuk sementara waktu website belum dapat diakses. Silakan kembali beberapa saat lagi.
          </p>
        </div>

        <div className="pt-4 border-t border-white/[0.08] space-y-2">
          <p className="text-[11px] text-zinc-500">Butuh informasi atau bantuan mendesak?</p>
          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-zinc-300">
            <a
              href="https://wa.me/6285283905537"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-emerald-400 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span>085283905537</span>
            </a>
            <a
              href="https://instagram.com/fahmixs_12"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-amber-300 transition-colors"
            >
              <Instagram className="w-3.5 h-3.5 text-amber-400" />
              <span>@fahmixs_12</span>
            </a>
            <a
              href="mailto:fahmihartanto6@gmail.com"
              className="inline-flex items-center gap-1 hover:text-amber-300 transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-zinc-400" />
              <span>fahmihartanto6@gmail.com</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
