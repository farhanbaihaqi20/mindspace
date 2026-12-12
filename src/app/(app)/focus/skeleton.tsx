/**
 * Skeleton halaman, dipakai bersama oleh Suspense di page dan
 * loading.tsx supaya navigasi langsung menampilkan umpan balik
 * yang sama tanpa menunggu data server.
 */
export function FocusPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman Focus & Recovery"
      className="flex w-full animate-pulse flex-col gap-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2">
          <div className="h-9 w-56 rounded-control bg-tint" />
          <div className="h-5 w-80 max-w-full rounded-control bg-tint" />
        </div>
        <div className="h-11 w-full rounded-control bg-tint lg:w-64" />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex h-[420px] w-full flex-col items-center justify-center gap-4 rounded-card border border-border bg-surface p-8">
          <div className="size-24 rounded-full bg-tint" />
          <div className="h-6 w-40 rounded-badge bg-tint" />
          <div className="h-14 w-36 rounded-control bg-tint" />
          <div className="h-11 w-48 rounded-control bg-tint" />
        </div>
        <div className="flex flex-col gap-4">
          <div className="h-[340px] w-full rounded-card border border-border bg-surface p-6" />
          <div className="h-[150px] w-full rounded-card border border-border bg-surface p-6" />
        </div>
      </div>

      <div className="h-[220px] w-full rounded-card border border-border bg-surface p-6" />
    </div>
  );
}
