/**
 * Skeleton halaman, dipakai bersama oleh Suspense di page dan
 * loading.tsx supaya navigasi langsung menampilkan umpan balik
 * yang sama tanpa menunggu data server.
 */
export function SettingsPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman Pengaturan"
      className="mx-auto flex w-full max-w-[832px] animate-pulse flex-col gap-6"
    >
      <div className="flex flex-col gap-2">
        <div className="h-8 w-56 rounded-control bg-tint" />
        <div className="h-5 w-80 max-w-full rounded-control bg-tint" />
      </div>

      {/* Profil & Preferensi skeletons */}
      {[1, 2].map((section) => (
        <div
          key={section}
          className="flex flex-col gap-5 rounded-card border border-border bg-surface p-5 lg:p-6"
        >
          <div className="flex items-start gap-3">
            <div className="size-9 rounded-control bg-tint" />
            <div className="flex flex-col gap-1.5">
              <div className="h-5 w-36 rounded-control bg-tint" />
              <div className="h-4 w-64 max-w-full rounded-control bg-tint" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 md:grid-cols-2">
            <div className="h-11 rounded-control bg-background" />
            <div className="h-11 rounded-control bg-background" />
          </div>
        </div>
      ))}

      {/* Waktu Tersedia skeleton */}
      <div className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 lg:p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="h-6 w-44 rounded-control bg-tint" />
          <div className="h-11 w-32 rounded-control bg-tint" />
        </div>
        <div className="h-16 rounded-control bg-background" />
      </div>

      {/* Privasi, Hapus Akun & Sesi skeletons */}
      <div className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 lg:p-6">
        <div className="h-6 w-52 rounded-control bg-tint" />
        <div className="h-12 rounded-control bg-background" />
        <div className="h-12 rounded-control bg-background" />
      </div>
      <div className="h-24 rounded-card border border-danger/40 bg-surface p-5 lg:p-6" />
      <div className="h-20 rounded-card border border-border bg-surface p-5 lg:p-6" />
    </div>
  );
}
