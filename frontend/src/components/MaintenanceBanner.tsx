export default function MaintenanceBanner() {
  if (process.env.NEXT_PUBLIC_SHOW_MAINTENANCE_BANNER !== 'true') {
    return null;
  }

  return (
    <div className="w-full bg-amber-500/15 border-b border-amber-500/30 text-amber-300 text-xs sm:text-sm py-2 px-4 text-center">
      Pemberitahuan: Akan dilakukan pemeliharaan sistem pada [tanggal, jam WIB].
      Beberapa fitur pembaruan data mungkin sementara tidak tersedia.
    </div>
  );
}