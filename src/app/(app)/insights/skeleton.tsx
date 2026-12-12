/**
 * Skeleton halaman, dipakai bersama oleh Suspense di page dan
 * loading.tsx supaya navigasi langsung menampilkan umpan balik
 * yang sama tanpa menunggu data server.
 */
export function InsightsPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman Weekly Insight"
      className="flex w-full animate-pulse flex-col gap-4 lg:gap-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="hidden flex-col gap-2 lg:flex">
          <div className="h-9 w-[340px] rounded-control bg-border/60" />
          <div className="h-5 w-[420px] rounded-control bg-border/40" />
        </div>
        <div className="h-[44px] w-full rounded-control border border-border bg-surface lg:w-[290px]" />
      </div>
      <div className="h-[116px] rounded-card border border-border bg-tint p-4 lg:p-6" />
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-3 lg:gap-6">
        <div className="hidden h-[128px] rounded-card border border-border bg-surface p-6 lg:block" />
        <div className="h-[92px] rounded-card border border-border bg-surface p-4 lg:h-[128px] lg:p-6" />
        <div className="h-[92px] rounded-card border border-border bg-surface p-4 lg:h-[128px] lg:p-6" />
      </div>
      <div className="h-[260px] rounded-card border border-border bg-surface p-4 lg:h-[310px] lg:p-6" />
    </div>
  );
}
