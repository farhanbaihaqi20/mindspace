"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { DeleteAccountDialog } from "@/features/settings/components/delete-account-dialog";

type DeleteAccountSectionProps = {
  userEmail: string;
};

export function DeleteAccountSection({ userEmail }: DeleteAccountSectionProps) {
  const [dialogOpen, setDialogOpen] = React.useState(false);

  return (
    <section aria-labelledby="settings-section-delete-account">
      <Card
        size="lg"
        tone="surface"
        className="border-danger/40 p-5 lg:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-control bg-danger/10 text-danger">
              <MaterialIcon name="warning" size={20} aria-hidden="true" />
            </div>
            <div className="flex min-w-0 flex-col gap-0.5">
              <h2
                id="settings-section-delete-account"
                className="text-[18px] leading-[26px] font-semibold text-danger"
              >
                Hapus Akun &amp; Semua Data
              </h2>
              <p className="text-[14px] leading-5 text-muted">
                Tindakan ini permanen tanpa masa tenggang dan akan menghapus
                seluruh riwayat check-in, tugas, blok ketersediaan, rencana,
                sesi fokus, serta laporan insight milikmu.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="destructive"
            onClick={() => setDialogOpen(true)}
            disabled={!userEmail}
            className="min-h-[44px] w-full shrink-0 sm:w-auto"
          >
            Hapus Akun Permanen
          </Button>
        </div>
      </Card>

      {dialogOpen ? (
        <DeleteAccountDialog
          userEmail={userEmail}
          onClose={() => setDialogOpen(false)}
        />
      ) : null}
    </section>
  );
}
