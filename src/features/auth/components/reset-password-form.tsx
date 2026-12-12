"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  cancelRecoveryAction,
  resetPasswordAction,
} from "@/lib/auth/actions";
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from "@/lib/auth/schemas";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";

export function ResetPasswordForm() {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: ResetPasswordInput) {
    setServerError(null);
    try {
      const result = await resetPasswordAction(values);

      if (!result.ok) {
        if (result.fieldErrors) {
          for (const [field, message] of Object.entries(result.fieldErrors)) {
            if (field === "password" || field === "confirmPassword") {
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
      setServerError(
        "Terjadi kendala koneksi saat menyimpan kata sandi. Silakan coba lagi.",
      );
    }
  }

  return (
    <div className="flex w-full flex-col gap-6">
      {/* Mobile Header above Card */}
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
            Buat Kata Sandi Baru
          </h1>
          <p className="text-[14px] leading-[22px] text-muted">
            Minimal 8 karakter.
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
              Buat Kata Sandi Baru
            </h1>
            <p className="text-[14px] leading-[22px] text-muted">
              Minimal 8 karakter.
            </p>
          </div>
        </div>

        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
          aria-busy={isSubmitting}
        >
          <fieldset disabled={isSubmitting} className="contents">
          <Field
            label="Kata Sandi Baru"
            htmlFor="password"
            hint="Gunakan minimal 8 karakter dengan kombinasi huruf dan angka."
            error={errors.password?.message}
          >
            <PasswordInput
              id="password"
              autoComplete="new-password"
              placeholder="Minimal 8 karakter"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
          </Field>

          <Field
            label="Konfirmasi Kata Sandi"
            htmlFor="confirmPassword"
            error={errors.confirmPassword?.message}
          >
            <PasswordInput
              id="confirmPassword"
              autoComplete="new-password"
              placeholder="Ulangi kata sandi baru"
              aria-invalid={Boolean(errors.confirmPassword)}
              {...register("confirmPassword")}
            />
          </Field>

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
          loadingLabel="Menyimpan..."
          >
            {isSubmitting ? "Menyimpan..." : "Simpan Kata Sandi Baru"}
          </Button>
            </fieldset>
          </form>

        {/* Desktop Card Footer */}
        <div className="hidden flex-col gap-2 pt-2 lg:flex">
          <div className="h-px w-full bg-border" />
          <div className="flex h-11 items-center">
            <form action={cancelRecoveryAction}>
<CancelRecoveryLink />
            </form>
          </div>
        </div>

        {/* Mobile Card Footer */}
        <form action={cancelRecoveryAction} className="flex flex-col lg:hidden">
<CancelRecoveryButton />
        </form>
      </Card>
    </div>
  );
}

function CancelRecoveryLink() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending || undefined}
      className="inline-flex cursor-pointer items-center gap-2 text-[14px] leading-[22px] font-normal text-primary hover:underline disabled:opacity-50"
    >
      {pending ? <Spinner size={18} /> : null}
      <span role={pending ? "status" : undefined}>
        {pending ? "Memuat..." : "‹ Kembali ke Masuk"}
      </span>
    </button>
  );
}

function CancelRecoveryButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="outline"
      className="w-full border-border/60 text-primary"
      loading={pending}
      loadingLabel="Memuat..."
    >
      ‹ Kembali ke Masuk
    </Button>
  );
}
