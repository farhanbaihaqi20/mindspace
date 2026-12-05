import { EmptyRouteShell } from "@/components/layout/empty-route-shell";

export default function DashboardPage() {
  return (
    <EmptyRouteShell
      eyebrow="Beranda"
      title="Dashboard"
      description="Ringkasan kondisi harian, tugas aktif, jadwal diterima, dan aktivitas fokus."
      moriPose="mori-wave.png"
    />
  );
}
