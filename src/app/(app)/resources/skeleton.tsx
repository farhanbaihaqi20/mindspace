/**
 * Skeleton halaman, dipakai bersama oleh Suspense di page dan
 * loading.tsx supaya navigasi langsung menampilkan umpan balik
 * yang sama tanpa menunggu data server.
 */
export function ResourcesPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman Resource Center"
      className="flex w-full animate-pulse flex-col gap-4 lg:gap-6"
    >
      <div className="hidden items-center gap-4 lg:flex">
        <div className="size-16 rounded-full bg-tint" />
        <div className="flex flex-col gap-2">
          <div className="h-9 w-64 rounded-control bg-tint" />
          <div className="h-5 w-[520px] max-w-full rounded-control bg-tint" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="h-[44px] w-24 rounded-pill bg-tint" />
        <div className="h-[44px] w-32 rounded-pill bg-tint" />
        <div className="h-[44px] w-32 rounded-pill bg-tint" />
        <div className="h-[44px] w-40 rounded-pill bg-tint" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
        <div className="h-[132px] rounded-card border border-border bg-surface lg:h-[188px]" />
        <div className="h-[132px] rounded-card border border-border bg-surface lg:h-[188px]" />
        <div className="hidden h-[188px] rounded-card border border-border bg-surface lg:block" />
        <div className="hidden h-[188px] rounded-card border border-border bg-surface lg:block" />
      </div>
    </div>
  );
}
