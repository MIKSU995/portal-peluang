export function MaintenanceBanner() {
  if (process.env.NEXT_PUBLIC_SHOW_MAINTENANCE_BANNER !== 'true') {
    return null;
  }

  return (
    <div
      role="status"
      className="w-full border-b border-amber-300/60 bg-amber-50 px-4 py-2 text-center text-sm font-medium text-amber-900"
    >
      Peringatan: Web ini sedang dalam maintenance.
    </div>
  );
}