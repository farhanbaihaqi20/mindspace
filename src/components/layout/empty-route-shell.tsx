import Image from "next/image";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { buttonVariants } from "@/components/ui/button";
import { BackButton } from "@/components/ui/back-button";
import { cn } from "@/lib/utils";

type EmptyRouteShellProps = {
  title: string;
  description: string;
  eyebrow?: string;
  moriPose?:
    | "mori-wave.png"
    | "mori-calm.png"
    | "mori-confused.png"
    | "mori-focus.png"
    | "mori-read.png"
    | "mori-relax.png";
  actionLabel?: string;
  actionHref?: string;
};

export function EmptyRouteShell({
  title,
  description,
  eyebrow,
  moriPose = "mori-wave.png",
  actionLabel,
  actionHref,
}: EmptyRouteShellProps) {
  return (
    <div className="flex flex-col gap-6">
      <BackButton fallbackHref="/dashboard" className="self-start" />
      <div className="flex flex-col gap-1">
        {eyebrow ? (
          <p className="text-[12px] leading-4 font-semibold tracking-[0.12px] text-muted uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-[28px] leading-9 font-semibold text-ink">
          {title}
        </h1>
        <p className="text-[14px] leading-[22px] text-muted">{description}</p>
      </div>

      <Card size="lg" tone="surface" className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:gap-6">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-full border border-border bg-tint/40">
          <Image
            src={`/assets/mori/${moriPose}`}
            alt="Maskot MORI"
            width={64}
            height={64}
            className="size-full object-cover"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <Pill variant="surface" className="w-fit">
            Kerangka Halaman
          </Pill>
          <p className="text-[16px] leading-6 font-semibold text-ink">
            {title} siap digunakan pada tahap implementasi modul berikutnya.
          </p>
          <p className="text-[14px] leading-[22px] text-muted">
            Navigasi, tata letak responsif, dan sistem desain sudah terpasang pada halaman ini.
          </p>
        </div>
        {actionLabel && actionHref ? (
          <Link
            href={actionHref}
            className={cn(buttonVariants({ variant: "secondary" }), "shrink-0")}
          >
            {actionLabel}
          </Link>
        ) : null}
      </Card>
    </div>
  );
}
