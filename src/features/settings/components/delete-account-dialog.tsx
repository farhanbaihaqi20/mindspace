"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MaterialIcon } from "@/components/ui/material-icon";
import { useDialogBehavior } from "@/features/tasks/components/use-dialog-behavior";
import { deleteAccountAction } from "@/lib/profile/actions";
import {
  deleteAccountSchema,
  type DeleteAccountInput,
} from "@/lib/profile/schemas";

type DeleteAccountDialogProps = {
  userEmail: string;
  onClose: () => void;
};

export function DeleteAccountDialog({
  userEmail,
  onClose,
}: DeleteAccountDialogProps) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const form = useForm<DeleteAccountInput>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: {
      confirmEmail: "",
    },
  });

  const isSubmitting = form.formState.isSubmitting;
  const typedEmail = useWatch({
    control: form.control,
    name: "confirmEmail",
  });
  const isEmailMatched = Boolean(userEmail) && typedEmail === userEmail;

  const handleRequestClose = React.useCallback(() => {
    if (!isSubmitting) {
      onClose();
    }
  }, [isSubmitting, onClose]);

  const { containerRef, handleBackdropMouseDown } =
    useDialogBehavior(handleRequestClose);

  async function onSubmit(values: DeleteAccountInput) {
    if (!isEmailMatched || isSubmitting) return;
    setServerError(null);

    try {
      const result = await deleteAccountAction(values);

      if (!result.ok) {
        if (result.fieldErrors?.confirmEmail) {
          form.setError("confirmEmail", {
            message: result.fieldErrors.confirmEmail,
          });
        }
        setServerError(result.message);
        return;
      }

      router.replace(result.redirectTo);
      router.refresh();
    } catch {
      setServerError(
        "Gagal terhubung ke server saat menghapus akun. Tidak ada perubahan yang dikonfirmasi; silakan coba lagi.",
      );
    }
  }

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-account-dialog-title"
      aria-describedby="delete-account-dialog-consequences"
      onMouseDown={handleBackdropMouseDown}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
    >
      <Card
        size="lg"
        tone="surface"
        className="max-h-[90vh] w-full max-w-[480px] overflow-y-auto p-6 shadow-md"
      >
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-danger/10 text-danger">
            <MaterialIcon name="delete_forever" size={20} aria-hidden="true" />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <h2
              id="delete-account-dialog-title"
              className="text-[18px] leading-[26px] font-semibold text-ink"
            >
              Hapus Akun Secara Permanen?
            </h2>
            <p className="text-[14px] leading-[22px] text-muted">
              Konfirmasi dua tahap sebelum seluruh data akunmu dihapus.
            </p>
          </div>
        </div>

        <div
          id="delete-account-dialog-consequences"
          className="mt-4 rounded-control border border-danger/30 bg-danger/10 p-4 text-[13px] leading-5 text-ink"
        >
          <p className="font-semibold text-danger">
            Konsekuensi penghapusan permanen:
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>
              Semua data pribadimu (profil, daily check-in, tugas, blok
              ketersediaan, rencana jadwal, sesi fokus, dan laporan insight) akan
              langsung dihapus permanen.
            </li>
            <li>
              Tidak ada masa retensi, arsip cadangan akun, atau masa tenggang
              pemulihan.
            </li>
            <li>
              Kamu tetap dapat mendaftar ulang dengan alamat email yang sama
              sebagai akun baru yang kosong.
            </li>
          </ul>
        </div>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="mt-4 flex flex-col gap-4"
          noValidate
          aria-busy={isSubmitting}
        >
          <fieldset disabled={isSubmitting} className="contents">
          <Field
            label={`Ketik alamat email akunmu (${userEmail}) untuk mengonfirmasi`}
            htmlFor="delete-account-confirm-email"
            error={form.formState.errors.confirmEmail?.message}
          >
            <Input
              id="delete-account-confirm-email"
              type="email"
              autoComplete="off"
              spellCheck={false}
              placeholder={userEmail}
              disabled={isSubmitting}
              aria-invalid={Boolean(form.formState.errors.confirmEmail)}
              className="min-h-[44px]"
              {...form.register("confirmEmail")}
            />
          </Field>

          <p
            aria-live="polite"
            className="text-[12px] leading-4 text-muted"
          >
            {typedEmail.length === 0
              ? "Tombol hapus aktif hanya jika alamat email diketik sama persis."
              : isEmailMatched
                ? "Alamat email cocok. Kamu dapat melanjutkan penghapusan permanen."
                : "Alamat email belum cocok persis dengan akunmu."}
          </p>

          {serverError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] leading-5 font-medium text-danger"
            >
              <MaterialIcon
                name="error_outline"
                size={18}
                className="mt-0.5 shrink-0"
              />
              <span>{serverError}</span>
            </div>
          ) : null}

          <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={handleRequestClose}
              disabled={isSubmitting}
              className="min-h-[44px] w-full sm:w-auto"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={!isEmailMatched || isSubmitting}
              className="min-h-[44px] w-full sm:w-auto"
          loading={isSubmitting}
          loadingLabel="Menghapus Akun..."
            >
              {isSubmitting ? "Menghapus Akun..." : "Hapus Akun Permanen"}
            </Button>
          </div>
            </fieldset>
          </form>
      </Card>
    </div>
  );
}
