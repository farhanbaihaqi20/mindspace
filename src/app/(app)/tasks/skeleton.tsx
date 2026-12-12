/**
 * Skeleton halaman, dipakai bersama oleh Suspense di page dan
 * loading.tsx supaya navigasi langsung menampilkan umpan balik
 * yang sama tanpa menunggu data server.
 */
export function TasksPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat daftar tugas"
      className="flex w-full animate-pulse flex-col gap-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="h-8 w-44 rounded-control bg-tint" />
          <div className="h-5 w-72 max-w-full rounded-control bg-tint" />
        </div>
        <div className="hidden h-11 w-44 rounded-control bg-tint lg:block" />
      </div>
      <div className="h-[68px] w-full rounded-card border border-border bg-surface p-4">
        <div className="h-9 w-64 max-w-full rounded-pill bg-tint" />
      </div>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(340px,1fr)]">
        <div className="flex flex-col gap-4">
          <div className="h-[118px] w-full rounded-control border border-border bg-surface" />
          <div className="h-[118px] w-full rounded-control border border-border bg-surface" />
          <div className="h-[118px] w-full rounded-control border border-border bg-surface" />
        </div>
        <div className="hidden h-[420px] w-full rounded-card border border-border bg-surface lg:block" />
      </div>
    </div>
  );
}
