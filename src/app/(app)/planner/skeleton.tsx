/**
 * Skeleton halaman, dipakai bersama oleh Suspense di page dan
 * loading.tsx supaya navigasi langsung menampilkan umpan balik
 * yang sama tanpa menunggu data server.
 */
export function PlannerPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman Adaptive Planner"
      className="flex w-full animate-pulse flex-col gap-6"
    >
      <div className="flex flex-col gap-2">
        <div className="h-8 w-56 rounded-control bg-tint" />
        <div className="h-5 w-96 max-w-full rounded-control bg-tint" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="h-5 w-36 rounded-control bg-tint" />
          <div className="h-10 w-40 rounded-control bg-tint" />
          <div className="flex gap-1.5">
            <div className="h-9 w-20 rounded-pill bg-tint" />
            <div className="h-9 w-20 rounded-pill bg-tint" />
            <div className="h-9 w-20 rounded-pill bg-tint" />
          </div>
        </div>
        <div className="h-6 w-16 rounded-pill bg-tint" />
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(300px,355px)_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:gap-6">
        <div className="order-1 flex flex-col gap-4 rounded-card border border-border bg-surface p-6 lg:order-none lg:col-start-2 lg:row-span-3 lg:row-start-1">
          <div className="h-14 w-full rounded-control bg-sand/40" />
          <div className="h-20 w-full rounded-control bg-background" />
          <div className="h-10 w-full rounded-control bg-sand/40" />
          <div className="h-20 w-full rounded-control bg-background" />
        </div>
        <div className="order-2 h-[140px] w-full rounded-card border border-border bg-surface p-6 lg:order-none lg:col-start-1 lg:row-start-1 lg:h-[340px]" />
        <div className="order-3 h-[96px] w-full rounded-card border border-border bg-surface p-6 lg:order-none lg:col-start-1 lg:row-start-2 lg:h-[180px]" />
      </div>
    </div>
  );
}
