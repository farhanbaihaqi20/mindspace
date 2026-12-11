"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MaterialIcon } from "@/components/ui/material-icon";
import { DeleteDigitalLogDialog } from "@/features/digital-balance/components/delete-digital-log-dialog";
import { EditDigitalLogDialog } from "@/features/digital-balance/components/edit-digital-log-dialog";
import { createDigitalLogAction } from "@/lib/digital-balance/actions";
import {
  DIGITAL_CATEGORY_LABELS,
  DIGITAL_CATEGORY_OPTIONS,
  DIGITAL_CATEGORY_VALUES,
  DIGITAL_HISTORY_VISIBLE_ROWS,
  formatDigitalLocalDateLabel,
  summarizeDigitalLogsForDate,
  topDigitalCategories,
} from "@/lib/digital-balance/constants";
import type { DigitalBalancePageData } from "@/lib/digital-balance/queries";
import {
  digitalLogFormSchema,
  parseDigitalDurationInput,
  type DigitalLogFormValues,
} from "@/lib/digital-balance/schemas";
import type { DigitalActivityLogRow } from "@/types/database";

const SELECT_CLASS_NAME =
  "h-[44px] w-full cursor-pointer appearance-none rounded-control border border-border bg-surface px-4 pr-10 text-[14px] leading-[22px] font-normal text-ink transition-colors outline-none focus-visible:border-[1.5px] focus-visible:border-primary/75 aria-invalid:border-[1.5px] aria-invalid:border-danger disabled:cursor-not-allowed disabled:opacity-50";

type SuccessToast = {
  id: number;
  message: string;
};

function sortHistoryLogs(
  logs: DigitalActivityLogRow[],
): DigitalActivityLogRow[] {
  return [...logs].sort((a, b) => {
    if (a.local_date !== b.local_date) {
      return b.local_date.localeCompare(a.local_date);
    }
    return b.created_at.localeCompare(a.created_at);
  });
}

export function DigitalBalanceWorkspace({
  initialData,
}: {
  initialData: DigitalBalancePageData;
}) {
  const router = useRouter();
  const { timezone, todayLocalDate } = initialData;

  const [todayLogs, setTodayLogs] = React.useState<
    DigitalActivityLogRow[] | null
  >(initialData.todayLogs);
  const [historyLogs, setHistoryLogs] = React.useState<
    DigitalActivityLogRow[] | null
  >(initialData.historyLogs);
  const [showAllHistory, setShowAllHistory] = React.useState(false);
  const [editingLog, setEditingLog] =
    React.useState<DigitalActivityLogRow | null>(null);
  const [deletingLog, setDeletingLog] =
    React.useState<DigitalActivityLogRow | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [successToast, setSuccessToast] =
    React.useState<SuccessToast | null>(null);
  const toastTimerRef = React.useRef<number | null>(null);

  const showSuccessToast = React.useCallback((message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setSuccessToast({ id: Date.now(), message });
    toastTimerRef.current = window.setTimeout(() => {
      setSuccessToast(null);
      toastTimerRef.current = null;
    }, 4000);
  }, []);

  React.useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const form = useForm<DigitalLogFormValues>({
    resolver: zodResolver(digitalLogFormSchema),
    defaultValues: {
      localDate: todayLocalDate,
      category: "social_media",
      durationMinutesInput: "",
    },
  });

  const todaySummary = React.useMemo(
    () =>
      todayLogs === null
        ? null
        : summarizeDigitalLogsForDate(todayLogs, todayLocalDate),
    [todayLogs, todayLocalDate],
  );

  const applyCreatedLog = React.useCallback(
    (log: DigitalActivityLogRow) => {
      if (log.local_date === todayLocalDate) {
        setTodayLogs((current) =>
          current === null ? current : [log, ...current],
        );
      }
      setHistoryLogs((current) =>
        current === null
          ? current
          : sortHistoryLogs([
              log,
              ...current.filter((item) => item.id !== log.id),
            ]),
      );
    },
    [todayLocalDate],
  );

  const applyUpdatedLog = React.useCallback(
    (log: DigitalActivityLogRow) => {
      setTodayLogs((current) => {
        if (current === null) return current;
        const without = current.filter((item) => item.id !== log.id);
        return log.local_date === todayLocalDate ? [log, ...without] : without;
      });
      setHistoryLogs((current) =>
        current === null
          ? current
          : sortHistoryLogs(
              current.map((item) => (item.id === log.id ? log : item)),
            ),
      );
    },
    [todayLocalDate],
  );

  const applyDeletedLog = React.useCallback((log: DigitalActivityLogRow) => {
    setTodayLogs((current) =>
      current === null
        ? current
        : current.filter((item) => item.id !== log.id),
    );
    setHistoryLogs((current) =>
      current === null
        ? current
        : current.filter((item) => item.id !== log.id),
    );
  }, []);

  async function handleCreate(values: DigitalLogFormValues) {
    const durationMinutes = parseDigitalDurationInput(
      values.durationMinutesInput,
    );
    if (durationMinutes === null) {
      form.setError("durationMinutesInput", {
        message: "Durasi harus berupa bilangan bulat dalam menit.",
      });
      return;
    }

    setSubmitError(null);
    try {
      const result = await createDigitalLogAction({
        local_date: values.localDate,
        category: values.category,
        duration_minutes: durationMinutes,
        note: null,
      });

      if (!result.ok) {
        if (result.fieldErrors) {
          if (result.fieldErrors.local_date) {
            form.setError("localDate", {
              message: result.fieldErrors.local_date,
            });
          }
          if (result.fieldErrors.category) {
            form.setError("category", {
              message: result.fieldErrors.category,
            });
          }
          if (result.fieldErrors.duration_minutes) {
            form.setError("durationMinutesInput", {
              message: result.fieldErrors.duration_minutes,
            });
          }
        }
        setSubmitError(result.message);
        return;
      }

      applyCreatedLog(result.data);
      form.reset({
        localDate: values.localDate,
        category: values.category,
        durationMinutesInput: "",
      });
      showSuccessToast(result.message ?? "Catatan digital tersimpan.");
    } catch {
      setSubmitError("Gagal menyimpan catatan digital. Silakan coba lagi.");
    }
  }

  const categoryError = form.formState.errors.category?.message;
  const visibleHistoryLogs =
    historyLogs === null
      ? []
      : showAllHistory
        ? historyLogs
        : historyLogs.slice(0, DIGITAL_HISTORY_VISIBLE_ROWS);
  const topCategories =
    todaySummary === null
      ? []
      : topDigitalCategories(todaySummary.totalsByCategory, 2);

  return (
    <div className="flex w-full flex-col gap-4 lg:gap-6">
      <div className="hidden flex-col gap-1 lg:flex">
        <h1 className="text-[28px] leading-[36px] font-semibold text-ink">
          Digital Balance
        </h1>
        <p className="text-[14px] leading-[22px] text-muted">
          Catat durasi penggunaan perangkat secara manual untuk mengenali
          pembagian waktumu—tanpa penilaian moral.
        </p>
      </div>
      <h1 className="sr-only lg:hidden">Digital Balance</h1>

      {successToast ? (
        <div
          key={successToast.id}
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-24 z-50 flex min-h-[44px] items-center gap-2 rounded-control border border-border bg-surface px-4 py-3 text-[14px] leading-5 font-medium text-ink shadow-md lg:bottom-6"
        >
          <MaterialIcon name="check_circle" size={20} className="text-primary" />
          {successToast.message}
        </div>
      ) : null}

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[443px_minmax(0,1fr)] lg:items-start lg:gap-6">
        {/* Mobile stats grid (frame 7:547): two largest categories today. */}
        {todaySummary !== null ? (
          <div className="grid grid-cols-2 gap-2 lg:hidden">
            {topCategories.map((category) => (
              <Card key={category} className="p-4">
                <p className="text-[12px] leading-4 font-medium text-muted">
                  {DIGITAL_CATEGORY_LABELS[category]}
                </p>
                <p className="mt-1 text-[22px] leading-[28px] font-semibold text-ink">
                  {todaySummary.totalsByCategory[category]} mnt
                </p>
              </Card>
            ))}
          </div>
        ) : null}

        <Card className="p-4 lg:p-6">
          <CardTitle>
            <span className="lg:hidden">Tambah Catatan Manual</span>
            <span className="hidden lg:inline">Catat Aktivitas Digital</span>
          </CardTitle>

          <form
            onSubmit={(event) => void form.handleSubmit(handleCreate)(event)}
            className="mt-4 flex flex-col gap-4"
            noValidate
          >
            <Field
              label="Tanggal"
              htmlFor="digital-local-date"
              error={form.formState.errors.localDate?.message}
              className="hidden lg:flex"
            >
              <Input
                id="digital-local-date"
                type="date"
                className="h-[44px]"
                {...form.register("localDate")}
              />
            </Field>

            <Field
              label="Kategori"
              htmlFor="digital-category"
              error={categoryError}
            >
              <div className="relative">
                <select
                  id="digital-category"
                  aria-invalid={Boolean(categoryError)}
                  aria-describedby={
                    categoryError ? "digital-category-error" : undefined
                  }
                  className={SELECT_CLASS_NAME}
                  {...form.register("category")}
                >
                  {DIGITAL_CATEGORY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <MaterialIcon
                  name="expand_more"
                  size={20}
                  className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted"
                />
              </div>
            </Field>

            <Field
              label="Durasi (menit)"
              htmlFor="digital-duration"
              error={form.formState.errors.durationMinutesInput?.message}
            >
              <Input
                id="digital-duration"
                type="number"
                inputMode="numeric"
                min={1}
                max={1440}
                step={1}
                placeholder="Contoh: 45"
                className="h-[44px]"
                {...form.register("durationMinutesInput")}
              />
            </Field>

            {submitError ? (
              <div
                role="alert"
                className="rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] leading-5 font-medium text-danger"
              >
                {submitError}
              </div>
            ) : null}

            <Button
              type="submit"
              disabled={form.formState.isSubmitting}
              className="min-h-[44px] w-full"
            >
              {form.formState.isSubmitting
                ? "Menyimpan..."
                : "Simpan Catatan"}
            </Button>
          </form>
        </Card>

        <div className="flex flex-col gap-4 lg:gap-6">
          <Card className="p-4 lg:p-6">
            <CardTitle>Total per Kategori (Hari Ini)</CardTitle>
            {todaySummary === null ? (
              <div className="mt-4 flex flex-col items-start gap-3">
                <p role="alert" className="text-[14px] leading-[22px] text-danger">
                  Gagal memuat total kategori hari ini.
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => router.refresh()}
                  className="min-h-[44px]"
                >
                  Coba Lagi
                </Button>
              </div>
            ) : (
              <>
                <div className="mt-4 hidden grid-cols-5 gap-2 lg:grid">
                  {DIGITAL_CATEGORY_VALUES.map((category) => (
                    <div
                      key={category}
                      className="rounded-control border border-border bg-background px-3 py-3"
                    >
                      <p className="text-[12px] leading-4 font-medium text-muted">
                        {DIGITAL_CATEGORY_LABELS[category]}
                      </p>
                      <p className="mt-1 text-[20px] leading-[26px] font-semibold text-ink">
                        {todaySummary.totalsByCategory[category]} mnt
                      </p>
                    </div>
                  ))}
                </div>
                <ul className="mt-2 divide-y divide-border lg:hidden">
                  {DIGITAL_CATEGORY_VALUES.map((category) => (
                    <li
                      key={category}
                      className="flex min-h-[44px] items-center justify-between gap-3 py-2"
                    >
                      <span className="text-[14px] leading-5 text-ink">
                        {DIGITAL_CATEGORY_LABELS[category]}
                      </span>
                      <span className="text-[16px] leading-6 font-semibold text-ink">
                        {todaySummary.totalsByCategory[category]} mnt
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>

          <Card className="p-4 lg:p-6">
            <CardTitle>Riwayat Catatan</CardTitle>
            {historyLogs === null ? (
              <div className="mt-4 flex flex-col items-start gap-3">
                <p role="alert" className="text-[14px] leading-[22px] text-danger">
                  Gagal memuat riwayat catatan digital.
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => router.refresh()}
                  className="min-h-[44px]"
                >
                  Coba Lagi
                </Button>
              </div>
            ) : historyLogs.length === 0 ? (
              <p className="mt-4 text-[14px] leading-[22px] text-muted">
                Belum ada catatan digital. Catatan yang kamu simpan akan
                muncul di sini.
              </p>
            ) : (
              <>
                <ul className="mt-4 flex flex-col gap-2">
                  {visibleHistoryLogs.map((log) => (
                    <li
                      key={log.id}
                      className="flex items-center justify-between gap-3 rounded-control border border-border bg-background px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[14px] leading-5 font-medium text-ink">
                          {DIGITAL_CATEGORY_LABELS[log.category]} ·{" "}
                          {log.duration_minutes} menit
                        </p>
                        <p className="text-[12px] leading-4 text-muted">
                          {formatDigitalLocalDateLabel(log.local_date, timezone)}
                          {log.note ? ` · ${log.note}` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingLog(log)}
                          className="min-h-[44px] px-3 text-[12px]"
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setDeletingLog(log)}
                          className="min-h-[44px] px-3 text-[12px] text-danger hover:bg-danger/10"
                        >
                          Hapus
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
                {historyLogs.length > DIGITAL_HISTORY_VISIBLE_ROWS ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowAllHistory((current) => !current)}
                    className="mt-3 min-h-[44px] w-full"
                  >
                    {showAllHistory
                      ? "Tampilkan lebih sedikit"
                      : `Tampilkan semua (${historyLogs.length})`}
                  </Button>
                ) : null}
              </>
            )}
          </Card>
        </div>
      </div>

      {editingLog ? (
        <EditDigitalLogDialog
          log={editingLog}
          onClose={() => setEditingLog(null)}
          onUpdated={(updatedLog, message) => {
            applyUpdatedLog(updatedLog);
            setEditingLog(null);
            showSuccessToast(message);
          }}
        />
      ) : null}

      {deletingLog ? (
        <DeleteDigitalLogDialog
          log={deletingLog}
          timezone={timezone}
          onClose={() => setDeletingLog(null)}
          onDeleted={(deletedLog, message) => {
            applyDeletedLog(deletedLog);
            setDeletingLog(null);
            showSuccessToast(message);
          }}
        />
      ) : null}
    </div>
  );
}
