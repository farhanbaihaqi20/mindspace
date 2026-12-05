import { AuthShell } from "@/components/layout/auth-shell";
import { Card } from "@/components/ui/card";

export default function LoginPage() {
  return (
    <AuthShell switchPrompt="Belum punya akun? Daftar" switchHref="/register">
      <Card size="lg" tone="surface" className="flex w-full flex-col gap-6 p-6 lg:p-8">
        <div className="flex flex-col gap-1">
          <h1 className="text-[22px] leading-7 font-semibold text-ink">
            Masuk ke MindSpace
          </h1>
          <p className="text-[14px] leading-[22px] text-muted">
            Lanjutkan jadwal, check-in, dan sesi fokusmu.
          </p>
        </div>
        <div className="rounded-control border border-border bg-background p-4 text-[14px] leading-[22px] text-muted">
          Formulir masuk tersedia setelah integrasi autentikasi.
        </div>
      </Card>
    </AuthShell>
  );
}
