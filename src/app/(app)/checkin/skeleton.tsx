/**
 * Skeleton halaman, dipakai bersama oleh Suspense di page dan
 * loading.tsx supaya navigasi langsung menampilkan umpan balik
 * yang sama tanpa menunggu data server.
 */
export function CheckinPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman Daily Check-in"
      className="flex w-full animate-pulse flex-col gap-6"
    >
      <div className="flex items-center gap-4">
        <div className="size-14 shrink-0 rounded-full bg-tint lg:size-16" />
        <div className="flex flex-col gap-2">
          <div className="h-8 w-52 rounded-control bg-tint" />
          <div className="h-5 w-80 max-w-full rounded-control bg-tint" />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-6 rounded-card border border-border bg-surface p-4 lg:p-6">
        {[1, 2, 3, 4].map((row) => (
          <div key={row} className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="h-5 w-36 rounded-badge bg-tint" />
              <div className="h-4 w-44 rounded-badge bg-tint" />
            </div>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((item) => (
                <div
                  key={item}
                  className="h-11 rounded-control bg-background"
                />
              ))}
            </div>
          </div>
        ))}
        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <div className="h-5 w-40 rounded-badge bg-tint" />
          <div className="h-11 w-48 rounded-control bg-background" />
        </div>
      </div>
    </div>
  );
}
