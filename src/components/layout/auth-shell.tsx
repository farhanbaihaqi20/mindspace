import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { MaterialIcon } from "@/components/ui/material-icon";
import { BackButton } from "@/components/ui/back-button";

type AuthShellProps = {
  children: React.ReactNode;
  switchPrompt: string;
  switchPrefix?: string;
  switchHref: string;
  mobileBackHref?: string;
  footerNote?: string;
  cardMaxWidth?: "448" | "512";
};

export function AuthShell({
  children,
  switchPrompt,
  switchPrefix,
  switchHref,
  mobileBackHref = "/",
  footerNote = "Privasi data check-in dan tugas sepenuhnya milik akunmu.",
  cardMaxWidth = "512",
}: AuthShellProps) {
  return (
    <div className="flex min-h-screen w-full flex-col justify-between bg-background px-4 py-4 lg:px-8 lg:py-8">
      {/* Desktop Header */}
      <header className="mx-auto hidden h-11 w-full max-w-[1024px] items-center justify-between gap-4 lg:flex">
        <div className="flex items-center gap-2">
          <BackButton fallbackHref={mobileBackHref} />
          <Link href="/" className="flex items-center gap-2">
          <div className="relative size-9 shrink-0 overflow-hidden rounded-full border border-border bg-tint/40">
            <Image
              src="/assets/mori/mori-wave.png"
              alt="Maskot MORI MindSpace"
              width={36}
              height={36}
              className="size-full object-cover"
              priority
            />
          </div>
            <span className="text-[16px] leading-6 font-semibold text-ink">
              MindSpace
            </span>
          </Link>
        </div>
        <Link
          href={switchHref}
          className="text-[14px] leading-5 font-medium text-primary hover:underline"
        >
          {switchPrefix ? (
            <span className="text-ink">{switchPrefix} </span>
          ) : null}
          <span>{switchPrompt}</span>
        </Link>
      </header>

      {/* Mobile Header */}
      <header className="mx-auto flex h-11 w-full max-w-[512px] items-center justify-between gap-4 lg:hidden">
        <Link
          href={mobileBackHref}
          className="inline-flex h-11 items-center gap-1.5 text-[14px] leading-5 font-medium text-ink hover:text-primary"
        >
          <MaterialIcon name="arrow_back" size={18} />
          <span>Kembali</span>
        </Link>
        <Link
          href="/"
          className="text-[16px] leading-6 font-semibold text-ink"
        >
          MindSpace
        </Link>
      </header>

      <main
        className={`mx-auto my-4 flex w-full flex-1 items-center justify-center lg:my-8 ${
          cardMaxWidth === "448" ? "max-w-[448px]" : "max-w-[512px]"
        }`}
      >
        {children}
      </main>

      <footer className="mx-auto hidden w-full max-w-[1024px] text-center lg:block">
        <p className="text-[14px] leading-[22px] text-muted">{footerNote}</p>
      </footer>
    </div>
  );
}
