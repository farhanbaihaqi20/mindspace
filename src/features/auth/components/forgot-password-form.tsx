"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { requestPasswordResetOtpAction } from "@/lib/auth/actions";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/lib/auth/schemas";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  async function onSubmit(values: ForgotPasswordInput) {
    setServerError(null);
    try {
      const result = await requestPasswordResetOtpAction(values);

      if (!result.ok) {
        if (result.fieldErrors?.email) {
          setError("email", {
            type: "server",
            message: result.fieldErrors.email,
          });
        }
        setServerError(result.message);
        return;
      }

      router.push(result.redirectTo);
      router.refresh();
    } catch {
      setServerError(
        "Terjadi kendala koneksi saat mengirim permintaan. Silakan coba lagi.",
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
            Lupa Kata Sandi
          </h1>
          <p className="text-[14px] leading-[22px] text-muted">
            Masukkan email akunmu, kami kirim kode verifikasi 6 digit.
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
              Lupa Kata Sandi
            </h1>
            <p className="text-[14px] leading-[22px] text-muted">
              Masukkan email akunmu, kami kirim kode verifikasi 6 digit.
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
          <Field label="Email" htmlFor="email" error={errors.email?.message}>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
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
          loadingLabel="Mengirim..."
          >
            {isSubmitting ? "Mengirim..." : "Kirim Kode"}
          </Button>
            </fieldset>
          </form>

        {/* Desktop Card Footer */}
        <div className="hidden flex-col gap-2 pt-2 lg:flex">
          <div className="h-px w-full bg-border" />
          <div className="flex h-11 items-center">
            <Link
              href="/login"
              className="text-[14px] leading-[22px] font-normal text-primary hover:underline"
            >
              ‹ Kembali ke Masuk
            </Link>
          </div>
        </div>

        {/* Mobile Card Footer */}
        <div className="flex flex-col lg:hidden">
          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "w-full border-border/60 text-primary",
            )}
          >
            ‹ Kembali ke Masuk
          </Link>
        </div>
      </Card>
    </div>
  );
}
