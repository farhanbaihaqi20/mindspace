"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginAction } from "@/lib/auth/actions";
import { loginSchema, type LoginInput } from "@/lib/auth/schemas";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MaterialIcon } from "@/components/ui/material-icon";
import { cn } from "@/lib/utils";

export function LoginForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = React.useState(false);
  const [showForgotNote, setShowForgotNote] = React.useState(false);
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

        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
        >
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
            <div className="relative flex w-full items-center">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                aria-invalid={Boolean(errors.password)}
                className="pr-11"
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
                className="absolute right-3 inline-flex size-8 items-center justify-center rounded-badge text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
              >
                <MaterialIcon
                  name={showPassword ? "visibility_off" : "visibility"}
                  size={20}
                />
              </button>
            </div>
          </Field>

          <div className="hidden justify-end lg:flex">
            <button
              type="button"
              onClick={() => setShowForgotNote((prev) => !prev)}
              className="text-[14px] leading-5 font-normal text-primary hover:underline cursor-pointer"
            >
              Lupa kata sandi?
            </button>
          </div>

          {showForgotNote ? (
            <p className="rounded-control border border-border bg-background p-3 text-[13px] leading-5 text-muted">
              Fitur reset kata sandi mandiri belum tersedia pada tahap ini.
            </p>
          ) : null}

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
          >
            {isSubmitting ? "Memproses..." : "Masuk ke MindSpace"}
          </Button>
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
            <button
              type="button"
              onClick={() => setShowForgotNote((prev) => !prev)}
              className="text-[14px] leading-5 font-normal text-primary hover:underline cursor-pointer"
            >
              Lupa kata sandi?
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
