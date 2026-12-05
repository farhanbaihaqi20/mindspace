import { AuthShell } from "@/components/layout/auth-shell";
import { Card } from "@/components/ui/card";

export default function RegisterPage() {
  return (
    <AuthShell switchPrompt="Sudah punya akun? Masuk" switchHref="/login">
      <Card size="lg" tone="surface" className="flex w-full flex-col gap-6 p-6 lg:p-8">
        <div className="flex flex-col gap-1">
          <h1 className="text-[22px] leading-7 font-semibold text-ink">
            Buat akun MindSpace
          </h1>
          <p className="text-[14px] leading-[22px] text-muted">
            Mulai atur tugas dan ritme belajarmu tanpa tekanan.
          </p>
        </div>
        <div className="rounded-control border border-border bg-background p-4 text-[14px] leading-[22px] text-muted">
          Formulir pendaftaran tersedia setelah integrasi autentikasi.
        </div>
      </Card>
    </AuthShell>
  );
}
