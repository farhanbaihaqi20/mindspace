"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { MaterialIcon } from "@/components/ui/material-icon";

type LogoutButtonProps = {
  /** "full" desktop (ikon + teks), "icon" mobile (ikon saja). */
  mode: "full" | "icon" | "settings";
};

/**
 * Tombol Keluar di dalam form server action: useFormStatus memberi
 * keadaan pending begitu diklik, spinner tampil dan tombol nonaktif
 * sampai proses keluar selesai.
 */
export function LogoutButton({ mode }: LogoutButtonProps) {
  const { pending } = useFormStatus();

  if (mode === "icon") {
    return (
      <Button
        type="submit"
        variant="outline"
        size="icon"
        aria-label="Keluar"
        title="Keluar"
        loading={pending}
        loadingLabel={<span className="sr-only">Keluar...</span>}
      >
        <MaterialIcon name="logout" size={20} />
      </Button>
    );
  }

  if (mode === "settings") {
    return (
      <Button
        type="submit"
        variant="outline"
        size="default"
        className="min-h-[44px] w-full sm:w-auto"
        loading={pending}
        loadingLabel="Keluar..."
      >
        <MaterialIcon name="logout" size={18} />
        <span>Keluar</span>
      </Button>
    );
  }

  return (
    <Button
      type="submit"
      variant="outline"
      size="sm"
      className="h-9 px-3"
      loading={pending}
      loadingLabel="Keluar..."
    >
      <MaterialIcon name="logout" size={18} />
      <span>Keluar</span>
    </Button>
  );
}
