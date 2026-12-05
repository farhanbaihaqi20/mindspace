import { AuthShell } from "@/components/layout/auth-shell";
import { LoginForm } from "@/features/auth/components/login-form";

export default function LoginPage() {
  return (
    <AuthShell
      switchPrompt="Belum punya akun? Daftar"
      switchHref="/register"
      footerNote="Data akunmu hanya digunakan untuk menyimpan tugas, check-in, dan jadwal pribadimu."
      cardMaxWidth="448"
    >
      <LoginForm />
    </AuthShell>
  );
}
