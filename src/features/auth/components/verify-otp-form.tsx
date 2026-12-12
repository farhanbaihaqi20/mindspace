"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  resendRecoveryOtpAction,
  verifyRecoveryOtpAction,
} from "@/lib/auth/actions";
import { verifyOtpSchema, type VerifyOtpInput } from "@/lib/auth/schemas";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type VerifyOtpFormProps = {
  maskedEmail: string;
  initialCooldownSeconds: number;
};

const OTP_LENGTH = 6;

export function VerifyOtpForm({
  maskedEmail,
  initialCooldownSeconds,
}: VerifyOtpFormProps) {
  const router = useRouter();
  const [digits, setDigits] = React.useState<string[]>(() =>
    Array(OTP_LENGTH).fill(""),
  );
  const [secondsLeft, setSecondsLeft] = React.useState(initialCooldownSeconds);
  const [isResending, setIsResending] = React.useState(false);
  const [statusNotice, setStatusNotice] = React.useState<string | null>(null);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const inputRefs = React.useRef<(HTMLInputElement | null)[]>([]);

  const {
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<VerifyOtpInput>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: {
      token: "",
    },
  });

  React.useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  function updateDigits(nextDigits: string[]) {
    setDigits(nextDigits);
    setValue("token", nextDigits.join(""), { shouldValidate: false });
    if (serverError) {
      setServerError(null);
    }
  }

  function handleChange(index: number, rawValue: string) {
    const cleaned = rawValue.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      updateDigits(next);
      return;
    }

    if (cleaned.length > 1) {
      const next = [...digits];
      for (let i = 0; i < cleaned.length && index + i < OTP_LENGTH; i++) {
        next[index + i] = cleaned[i];
      }
      updateDigits(next);
      const focusIdx = Math.min(index + cleaned.length, OTP_LENGTH - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    updateDigits(next);
    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(
    index: number,
    event: React.KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = "";
      updateDigits(next);
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      event.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;
    event.preventDefault();
    const next = Array.from({ length: OTP_LENGTH }, (_, i) => pasted[i] ?? "");
    updateDigits(next);
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
  }

  async function onSubmit(values: VerifyOtpInput) {
    setServerError(null);
    setStatusNotice(null);
    try {
      const result = await verifyRecoveryOtpAction(values);

      if (!result.ok) {
        if (result.code === "RECOVERY_SESSION_EXPIRED") {
          router.replace("/forgot-password");
          return;
        }
        setServerError(result.message);
        return;
      }

      router.replace(result.redirectTo);
      router.refresh();
    } catch {
      setServerError(
        "Terjadi kendala koneksi saat memverifikasi kode. Silakan coba lagi.",
      );
    }
  }

  async function handleResend() {
    if (secondsLeft > 0 || isResending) return;
    setIsResending(true);
    setServerError(null);
    setStatusNotice(null);
    try {
      const result = await resendRecoveryOtpAction();
      if (!result.ok) {
        if (result.code === "RECOVERY_SESSION_EXPIRED") {
          router.replace("/forgot-password");
          return;
        }
        if (
          result.code === "COOLDOWN_ACTIVE" &&
          typeof result.remainingSeconds === "number"
        ) {
          setSecondsLeft(result.remainingSeconds);
        }
        setServerError(result.message);
        return;
      }

      setSecondsLeft(result.cooldownSeconds);
      setStatusNotice(result.message);
    } catch {
      setServerError("Gagal mengirim ulang kode. Silakan coba lagi.");
    } finally {
      setIsResending(false);
    }
  }

  const otpErrorMessage = serverError || errors.token?.message;
  const formattedSeconds = `00:${String(secondsLeft).padStart(2, "0")}`;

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
            Cek Email Kamu
          </h1>
          <p className="text-[14px] leading-[22px] text-muted">
            Kode 6 digit dikirim ke email kamu.
          </p>
          <p className="text-[14px] leading-[22px] text-primary">
            {maskedEmail}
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
              Cek Email Kamu
            </h1>
            <p className="text-[14px] leading-[22px] text-muted">
              Kode 6 digit dikirim ke email kamu.
            </p>
            <p className="text-[14px] leading-[22px] text-primary">
              {maskedEmail}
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
          <div className="flex flex-col gap-2">
            <div
              role="group"
              aria-label="Kode verifikasi 6 digit"
              className="grid w-full grid-cols-6 gap-2 sm:gap-3"
            >
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={1}
                  aria-label={`Digit ${index + 1}`}
                  aria-invalid={Boolean(otpErrorMessage)}
                  value={digit}
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  className={cn(
                    "h-[52px] w-full rounded-control border bg-surface text-center text-[18px] leading-6 font-semibold text-ink transition-colors outline-none focus-visible:border-[1.5px] focus-visible:border-primary/75 sm:h-[54px]",
                    otpErrorMessage
                      ? "border-[1.5px] border-danger"
                      : "border-[1.5px] border-primary/75",
                  )}
                />
              ))}
            </div>

            {otpErrorMessage ? (
              <p
                role="alert"
                className="text-[13px] leading-5 font-medium text-danger"
              >
                {otpErrorMessage}
              </p>
            ) : null}
          </div>

          {statusNotice ? (
            <p
              aria-live="polite"
              className="rounded-control border border-border bg-tint p-3 text-[13px] leading-5 text-ink"
            >
              {statusNotice}
            </p>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            className="w-full"
          loading={isSubmitting}
          loadingLabel="Memverifikasi..."
          >
            {isSubmitting ? "Memverifikasi..." : "Verifikasi Kode"}
          </Button>
            </fieldset>
          </form>

        <div className="text-[12px] leading-[22px]">
          {secondsLeft > 0 ? (
            <p className="text-muted">
              Kirim ulang kode dalam {formattedSeconds}
            </p>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending || isSubmitting}
              aria-busy={isResending || undefined}
              className="inline-flex cursor-pointer items-center gap-2 font-medium text-primary hover:underline disabled:opacity-50"
            >
              {isResending ? <Spinner size={18} /> : null}
              <span role={isResending ? "status" : undefined}>
                {isResending ? "Mengirim ulang..." : "Kirim ulang kode"}
              </span>
            </button>
          )}
        </div>

        {/* Desktop Card Footer */}
        <div className="hidden flex-col gap-2 pt-2 lg:flex">
          <div className="h-px w-full bg-border" />
          <div className="flex h-11 items-center">
            <Link
              href="/forgot-password"
              className="text-[14px] leading-[22px] font-normal text-primary hover:underline"
            >
              ‹ Ubah Email
            </Link>
          </div>
        </div>

        {/* Mobile Card Footer */}
        <div className="flex flex-col lg:hidden">
          <Link
            href="/forgot-password"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "w-full border-border/60 text-primary",
            )}
          >
            ‹ Ubah Email
          </Link>
        </div>
      </Card>
    </div>
  );
}
