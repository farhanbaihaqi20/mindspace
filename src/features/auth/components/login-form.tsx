"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginAction } from "@/lib/auth/actions";
import { loginSchema, type LoginInput } from "@/lib/auth/schemas";
import {
  PRIVACY_LINK_LABEL,
  PRIVACY_PAGE_PATH,
} from "@/lib/privacy/content";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { cn } from "@/lib/utils";

type LoginFormProps = {
  resetSuccess?: boolean;
  accountDeleted?: boolean;
};

export function LoginForm({
  resetSuccess = false,
  accountDeleted = false,
}: LoginFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(values: LoginInput) {
    setServerError(null);
    try {
      const result = await loginAction(values);

      if (!result.ok) {
        if (result.fieldErrors) {
          for (const [field, message] of Object.entries(result.fieldErrors)) {
            if (field === "email" || field === "password") {
              setError(field, { type: "server", message });
            }
          }
        }
        setServerError(result.message);
        return;
      }

      router.replace(result.redirectTo);
      router.refresh();
    } catch {
      setServerError("Terjadi kendala koneksi saat masuk. Silakan coba lagi.");
    }
  }

  return (
    <div className="flex w-full flex-col gap-6">
      {/* Mobile Header inside main column */}
      <div className="flex items-center gap-4 lg:hidden">
        <div className="relative size-12 shrink-0 overflow-hidden rounded-full border border-border bg-tint/40">
          <Image
            src="/assets/mori/mori-wave.png"
            alt="Maskot MORI MindSpace"
            width={48}
            height={48}
            className="size-full object-cover"
          />
        </div>
        <div className="flex flex-col">
          <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.22px] text-ink">
            Masuk
          </h1>
          <p className="text-[14px] leading-[22px] text-muted">
            Lanjutkan ritme harianmu.
          </p>
        </div>
      </div>

      <Card
        size="lg"
        tone="surface"
        className="flex w-full flex-col gap-6 p-6 lg:p-8"
      >
        {/* Desktop Card Header */}
        <div className="hidden items-center gap-4 lg:flex">
          <div className="relative size-12 shrink-0 overflow-hidden rounded-full border border-border bg-tint/40">
            <Image
              src="/assets/mori/mori-wave.png"
              alt="Maskot MORI MindSpace"
              width={48}
              height={48}
              className="size-full object-cover"
            />
          </div>
          <div className="flex flex-col">
            <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.22px] text-ink">
              Selamat datang kembali
            </h1>
            <p className="text-[14px] leading-[22px] text-muted">
              Masuk untuk melihat ritme dan rencanamu hari ini.
            </p>
          </div>
        </div>

        {resetSuccess ? (
          <div
            role="status"
            className="rounded-control border border-border bg-tint p-3 text-[14px] leading-[22px] text-ink"
          >
            Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi
            barumu.
          </div>
        ) : null}

        {accountDeleted ? (
          <div
            role="status"
            className="rounded-control border border-border bg-tint p-3 text-[14px] leading-[22px] text-ink"
          >
            Akunmu dan seluruh data pribadinya telah dihapus secara permanen.
          </div>
        ) : null}

        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
          aria-busy={isSubmitting}
        >
          <fieldset disabled={isSubmitting} className="contents">
          <Field label="Email" htmlFor="email" error={errors.email?.message}>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="nadia.putri@mahasiswa.ac.id"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
          </Field>

          <Field
            label="Kata Sandi"
            htmlFor="password"
            error={errors.password?.message}
          >
            <PasswordInput
              id="password"
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
          </Field>

          <div className="hidden justify-end lg:flex">
            <Link
              href="/forgot-password"
              className="text-[14px] leading-5 font-normal text-primary hover:underline"
            >
              Lupa kata sandi?
            </Link>
          </div>

          {serverError ? (
            <div
              role="alert"
              className="rounded-control border border-danger/40 bg-danger/10 p-3 text-[14px] leading-[22px] text-danger"
            >
              {serverError}
            </div>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            className="w-full"
          loading={isSubmitting}
          loadingLabel="Memproses..."
          >
            {isSubmitting ? "Memproses..." : "Masuk ke MindSpace"}
          </Button>
            </fieldset>
          </form>

        {/* Desktop Card Footer */}
        <div className="hidden flex-col gap-2 pt-2 lg:flex">
          <div className="h-px w-full bg-border" />
          <div className="flex h-11 items-center justify-between text-[14px]">
            <span className="leading-[22px] text-muted">
              Baru di Campus Rhythm?
            </span>
            <Link
              href="/register"
              className="leading-5 font-medium text-primary hover:underline"
            >
              Buat Akun
            </Link>
          </div>
        </div>

        {/* Mobile Card Footer */}
        <div className="flex flex-col gap-3 lg:hidden">
          <Link
            href="/register"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "w-full border-border/60 text-primary",
            )}
          >
            Belum punya akun? Daftar di sini
          </Link>
          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-[14px] leading-5 font-normal text-primary hover:underline"
            >
              Lupa kata sandi?
            </Link>
          </div>
        </div>

        <div className="flex items-center justify-center border-t border-border pt-2">
          <Link
            href={PRIVACY_PAGE_PATH}
            className="inline-flex min-h-[44px] items-center text-[13px] leading-5 font-medium text-primary underline underline-offset-4 hover:text-primary/80"
          >
            {PRIVACY_LINK_LABEL}
          </Link>
        </div>
      </Card>
    </div>
  );
}
