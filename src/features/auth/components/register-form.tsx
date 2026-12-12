"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerAction } from "@/lib/auth/actions";
import { registerSchema, type RegisterInput } from "@/lib/auth/schemas";
import {
  PRIVACY_LINK_LABEL,
  PRIVACY_PAGE_PATH,
} from "@/lib/privacy/content";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

export function RegisterForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = React.useState(false);
  const [serverError, setServerError] = React.useState<{
    message: string;
    showLoginLink?: boolean;
  } | null>(null);

  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      displayName: "",
      email: "",
      password: "",
      consent: false,
    },
  });

  async function onSubmit(values: RegisterInput) {
    setServerError(null);
    try {
      const result = await registerAction(values);

      if (!result.ok) {
        if (result.fieldErrors) {
          for (const [field, message] of Object.entries(result.fieldErrors)) {
            if (
              field === "displayName" ||
              field === "email" ||
              field === "password" ||
              field === "consent"
            ) {
              setError(field, { type: "server", message });
            }
          }
        }
        setServerError({
          message: result.message,
          showLoginLink: result.code === "AUTH_EMAIL_IN_USE",
        });
        return;
      }

      router.replace(result.redirectTo);
      router.refresh();
    } catch {
      setServerError({
        message: "Terjadi kendala koneksi saat mendaftar. Silakan coba lagi.",
      });
    }
  }

  return (
    <div className="flex w-full flex-col gap-4">
      {/* Mobile Title above Card */}
      <div className="flex flex-col gap-1 lg:hidden">
        <h1 className="text-[24px] leading-8 font-semibold text-ink">
          Buat Akun
        </h1>
        <p className="text-[14px] leading-[22px] text-muted">
          Langkah awal menuju ritme kampus yang lebih seimbang.
        </p>
      </div>

      <Card
        size="lg"
        tone="surface"
        className="flex w-full flex-col gap-6 p-6 lg:p-8"
      >
        <div className="hidden flex-col gap-1 lg:flex">
          <h1 className="text-[22px] leading-7 font-semibold text-ink">
            Buat akun MindSpace
          </h1>
          <p className="text-[14px] leading-[22px] text-muted">
            Mulai atur tugas dan ritme belajarmu tanpa tekanan.
          </p>
        </div>

        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
          aria-busy={isSubmitting}
        >
          <fieldset disabled={isSubmitting} className="contents">
          <Field
            label="Nama Panggilan"
            htmlFor="displayName"
            error={errors.displayName?.message}
          >
            <Input
              id="displayName"
              type="text"
              autoComplete="name"
              placeholder="Contoh: Nadia Putri"
              aria-invalid={Boolean(errors.displayName)}
              {...register("displayName")}
            />
          </Field>

          <Field
            label="Email"
            htmlFor="email"
            error={errors.email?.message}
          >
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
            hint="Gunakan minimal 8 karakter dengan kombinasi huruf dan angka."
            error={errors.password?.message}
          >
            <div className="relative flex w-full items-center">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Minimal 8 karakter"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? "password-error" : "password-hint"
                }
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

          <div className="flex flex-col gap-1">
            <div
              className={cn(
                "flex items-start gap-2 rounded-control border bg-tint p-4",
                errors.consent ? "border-danger" : "border-border",
              )}
            >
              <Controller
                control={control}
                name="consent"
                render={({ field }) => (
                  <Checkbox
                    id="consent"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(errors.consent)}
                    className="mt-0.5"
                  />
                )}
              />
              <label
                htmlFor="consent"
                className="cursor-pointer text-[14px] leading-[22px] text-ink"
              >
                Saya memahami bahwa MindSpace adalah alat refleksi dan
                perencanaan pribadi, bukan layanan diagnosis atau terapi medis.
              </label>
            </div>
            {errors.consent?.message ? (
              <p className="text-[12px] leading-4 font-medium text-danger">
                {errors.consent.message}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-x-1.5 text-[13px] leading-5 text-muted">
              <span>Baca</span>
              <Link
                href={PRIVACY_PAGE_PATH}
                className="inline-flex min-h-[44px] items-center font-medium text-primary underline underline-offset-4 hover:text-primary/80"
              >
                {PRIVACY_LINK_LABEL}
              </Link>
            </div>
          </div>

          {serverError ? (
            <div
              role="alert"
              className="flex flex-col gap-1 rounded-control border border-danger/40 bg-danger/10 p-3 text-[14px] leading-[22px] text-danger"
            >
              <p>{serverError.message}</p>
              {serverError.showLoginLink ? (
                <Link
                  href="/login"
                  className="w-fit font-medium text-primary underline"
                >
                  Masuk ke akun yang sudah ada
                </Link>
              ) : null}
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
            {isSubmitting ? "Memproses..." : "Daftar & Lanjutkan"}
          </Button>
            </fieldset>
          </form>
      </Card>
    </div>
  );
}
