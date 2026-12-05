import { AuthShell } from "@/components/layout/auth-shell";
import { RegisterForm } from "@/features/auth/components/register-form";

export default function RegisterPage() {
  return (
    <AuthShell
      switchPrompt="Sudah punya akun? Masuk"
      switchHref="/login"
      footerNote="Privasi data check-in dan tugas sepenuhnya milik akunmu."
      cardMaxWidth="512"
    >
      <RegisterForm />
    </AuthShell>
  );
}
