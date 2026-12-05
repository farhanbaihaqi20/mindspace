import * as React from "react";
import Image from "next/image";
import Link from "next/link";

type AuthShellProps = {
  children: React.ReactNode;
  switchPrompt: string;
  switchHref: string;
  footerNote?: string;
};

export function AuthShell({
  children,
  switchPrompt,
  switchHref,
  footerNote = "Privasi data check-in dan tugas sepenuhnya milik akunmu.",
}: AuthShellProps) {
  return (
    <div className="flex min-h-screen w-full flex-col justify-between bg-background px-4 py-6 lg:px-8 lg:py-8">
      <header className="mx-auto flex w-full max-w-[1024px] items-center justify-between gap-4">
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
        <Link
          href={switchHref}
          className="text-[14px] leading-5 font-medium text-primary hover:underline"
        >
          {switchPrompt}
        </Link>
      </header>

      <main className="mx-auto my-8 flex w-full max-w-[512px] flex-1 items-center justify-center">
        {children}
      </main>

      <footer className="mx-auto w-full max-w-[1024px] text-center">
        <p className="text-[14px] leading-[22px] text-muted">{footerNote}</p>
      </footer>
    </div>
  );
}
