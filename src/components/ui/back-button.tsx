"use client";

import { useRouter } from "next/navigation";
import { MaterialIcon } from "@/components/ui/material-icon";
import { cn } from "@/lib/utils";

type BackButtonProps = {
  /** Route induk bila tidak ada history (halaman dibuka langsung). */
  fallbackHref?: string;
  label?: string;
  className?: string;
};

/**
 * Tombol kembali seperti frame mobile Figma (mis. Resource Center 7:1278):
 * ikon arrow_back 20 + teks "Kembali", target sentuh 44px, token warna.
 * Perilaku: router.back() bila ada history di tab ini, selain itu ke
 * fallbackHref supaya tidak keluar dari aplikasi.
 */
export function BackButton({
  fallbackHref = "/dashboard",
  label = "Kembali",
  className,
}: BackButtonProps) {
  const router = useRouter();

  function handleBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(fallbackHref);
  }

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label={label}
      className={cn(
        "inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-control pr-3 pl-1 text-[14px] leading-5 font-medium text-ink transition-colors outline-none hover:bg-tint/50 hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40",
        className,
      )}
    >
      <MaterialIcon name="arrow_back" size={20} />
      <span>{label}</span>
    </button>
  );
}
