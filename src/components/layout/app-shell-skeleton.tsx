/**
 * Kerangka shell statis untuk fallback Suspense layout app/content.
 * Ditampilkan seketika pada first load selagi sesi diverifikasi, menggantikan
 * layar kosong. Murni blok token, tanpa data pengguna dan tanpa tanggal,
 * supaya aman di-prerender ke static shell.
 */
export function AppShellSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat MindSpace"
      className="flex min-h-screen w-full animate-pulse bg-background text-ink"
    >
      {/* Sidebar desktop */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[240px] lg:shrink-0 lg:flex-col lg:gap-6 lg:border-r lg:border-border lg:bg-surface lg:p-4">
        <div className="flex h-12 items-center gap-2 px-2">
          <div className="size-8 shrink-0 rounded-full bg-tint" />
          <div className="flex flex-col gap-1.5">
            <div className="h-4 w-24 rounded-badge bg-tint" />
            <div className="h-3 w-20 rounded-badge bg-tint" />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
            <div key={item} className="h-11 w-full rounded-control bg-tint/60" />
          ))}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="flex h-[60px] w-full shrink-0 items-center justify-between border-b border-border bg-surface px-4 lg:h-[68px] lg:px-8">
          <div className="h-5 w-40 rounded-badge bg-tint" />
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-full bg-tint" />
            <div className="hidden h-4 w-24 rounded-badge bg-tint lg:block" />
          </div>
        </header>

        {/* Konten */}
        <main className="mx-auto flex w-full max-w-[1152px] flex-1 flex-col gap-4 p-4 pb-24 lg:gap-6 lg:p-8 lg:pb-8">
          <div className="flex flex-col gap-2">
            <div className="h-8 w-56 rounded-control bg-tint" />
            <div className="h-5 w-80 max-w-full rounded-control bg-tint" />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
            <div className="h-[180px] rounded-card border border-border bg-surface" />
            <div className="h-[180px] rounded-card border border-border bg-surface" />
          </div>
          <div className="h-[220px] rounded-card border border-border bg-surface" />
        </main>
      </div>

      {/* Bottom navigation mobile */}
      <div className="fixed inset-x-0 bottom-0 z-30 grid h-[68px] grid-cols-3 border-t border-border bg-surface lg:hidden">
        {[1, 2, 3].map((item) => (
          <div key={item} className="flex items-center justify-center">
            <div className="size-8 rounded-control bg-tint" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Skeleton kartu tengah untuk fallback layout auth dan onboarding.
 */
export function CenteredCardSkeleton({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className="flex min-h-screen w-full animate-pulse items-center justify-center bg-background p-4"
    >
      <div className="flex w-full max-w-[448px] flex-col gap-5 rounded-card border border-border bg-surface p-6">
        <div className="flex flex-col items-center gap-3">
          <div className="size-14 rounded-full bg-tint" />
          <div className="h-6 w-48 rounded-badge bg-tint" />
          <div className="h-4 w-64 max-w-full rounded-badge bg-tint" />
        </div>
        <div className="flex flex-col gap-3">
          <div className="h-11 w-full rounded-control bg-background" />
          <div className="h-11 w-full rounded-control bg-background" />
          <div className="h-11 w-full rounded-control bg-tint" />
        </div>
      </div>
    </div>
  );
}
