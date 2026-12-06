import { Suspense } from "react";
import { AuthShell } from "@/components/layout/auth-shell";
import { LoginForm } from "@/features/auth/components/login-form";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  const params = await searchParams;
  return <LoginForm resetSuccess={params.reset === "success"} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  return (
    <AuthShell
      switchPrompt="Belum punya akun? Daftar"
      switchHref="/register"
      footerNote="Data akunmu hanya digunakan untuk menyimpan tugas, check-in, dan jadwal pribadimu."
      cardMaxWidth="448"
    >
      <Suspense fallback={<LoginForm />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
