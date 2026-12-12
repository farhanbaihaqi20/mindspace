/**
 * Skeleton halaman, dipakai bersama oleh Suspense di page dan
 * loading.tsx supaya navigasi langsung menampilkan umpan balik
 * yang sama tanpa menunggu data server.
 */
export function DashboardPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman Dashboard"
      className="flex w-full animate-pulse flex-col gap-4 lg:gap-8"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.39fr)_minmax(0,1fr)] lg:gap-6">
        <div className="h-[90px] rounded-card border border-border bg-surface p-4 lg:h-[146px] lg:p-6" />
        <div className="grid grid-cols-4 justify-items-center gap-3 lg:hidden">
          <div className="size-[65px] rounded-control border border-border bg-surface" />
          <div className="size-[65px] rounded-control border border-border bg-surface" />
          <div className="size-[65px] rounded-control border border-border bg-surface" />
          <div className="size-[65px] rounded-control border border-border bg-surface" />
          <div className="size-[65px] rounded-control border border-border bg-surface" />
          <div className="size-[65px] rounded-control border border-border bg-surface" />
        </div>
        <div className="h-[146px] rounded-card border border-border bg-tint p-4 lg:p-6" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.39fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
        <div className="order-2 h-[180px] rounded-card border border-border bg-surface p-4 lg:order-none lg:col-start-2 lg:row-start-1 lg:h-[210px] lg:p-6" />
        <div className="order-1 h-[220px] rounded-card border border-border bg-surface p-4 lg:order-none lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:h-[360px] lg:p-6" />
        <div className="hidden h-[220px] rounded-card border border-border bg-surface p-6 lg:col-start-2 lg:row-start-2 lg:block" />
      </div>
    </div>
  );
}
