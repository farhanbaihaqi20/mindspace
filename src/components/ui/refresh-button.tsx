"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

type RefreshButtonProps = {
  label?: string;
  className?: string;
  variant?: "primary" | "secondary" | "outline" | "ghost";
};

/**
 * Tombol muat ulang halaman: klik langsung menampilkan spinner dan
 * menonaktifkan tombol sampai refresh selesai, supaya tidak diklik
 * berkali-kali saat jaringan lambat.
 */
export function RefreshButton({
  label = "Coba Lagi",
  className,
  variant = "secondary",
}: RefreshButtonProps) {
  const router = useRouter();
  const [isRefreshing, startRefresh] = React.useTransition();

  return (
    <Button
      type="button"
      variant={variant}
      loading={isRefreshing}
      loadingLabel="Memuat..."
      onClick={() => startRefresh(() => router.refresh())}
      className={className}
    >
      {label}
    </Button>
  );
}
