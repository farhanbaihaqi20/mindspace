import { AuthShell } from "@/components/layout/auth-shell";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      switchPrefix="Sudah punya akun?"
      switchPrompt="Masuk"
      switchHref="/login"
      mobileBackHref="/login"
      footerNote="Data akunmu hanya digunakan untuk menyimpan tugas, check-in, dan jadwal pribadimu."
      cardMaxWidth="448"
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
