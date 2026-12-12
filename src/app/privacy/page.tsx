import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Pill } from "@/components/ui/pill";
import { BackButton } from "@/components/ui/back-button";
import {
  PRIVACY_ACCESS_RULES,
  PRIVACY_CONSENT_ITEMS,
  PRIVACY_DATA_GROUPS,
  PRIVACY_DELETION_POLICY,
  PRIVACY_LINK_LABEL,
  PRIVACY_PAGE_SUBTITLE,
  PRIVACY_SETTINGS_LEAD,
} from "@/lib/privacy/content";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: `${PRIVACY_LINK_LABEL} — MindSpace`,
  description: PRIVACY_PAGE_SUBTITLE,
};

function PolicySectionHeader({
  id,
  icon,
  title,
  description,
  tone = "primary",
}: {
  id: string;
  icon: string;
  title: string;
  description?: string;
  tone?: "primary" | "danger";
}) {
  return (
    <div className="flex items-start gap-3">
      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-control",
          tone === "danger"
            ? "bg-danger/10 text-danger"
            : "bg-tint text-primary",
        )}
      >
        <MaterialIcon name={icon} size={20} aria-hidden="true" />
      </div>
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2
          id={id}
          className={cn(
            "text-[18px] leading-[26px] font-semibold",
            tone === "danger" ? "text-danger" : "text-ink",
          )}
        >
          {title}
        </h2>
        {description ? (
          <p className="text-[14px] leading-5 text-muted">{description}</p>
        ) : null}
      </div>
    </div>
  );
}

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-background text-ink">
      <header className="w-full border-b border-border bg-surface">
        <div className="mx-auto flex h-[64px] w-full max-w-[1152px] items-center justify-between gap-4 px-4 lg:h-[72px] lg:px-8">
          <Link href="/" className="flex min-h-[44px] items-center gap-2">
            <div className="relative size-8 shrink-0 overflow-hidden rounded-full border border-border bg-tint/40">
              <Image
                src="/assets/mori/mori-wave.png"
                alt="Maskot MORI MindSpace"
                width={32}
                height={32}
                className="size-full object-cover"
                priority
              />
            </div>
            <div className="flex flex-col">
              <span className="text-[16px] leading-6 font-semibold text-ink">
                MindSpace
              </span>
              <span className="hidden text-[12px] leading-4 font-medium tracking-[0.12px] text-muted sm:block">
                Campus Rhythm
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-[44px]",
              )}
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className={cn(
                buttonVariants({ variant: "primary" }),
                "min-h-[44px]",
              )}
            >
              Daftar
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[832px] flex-1 flex-col gap-6 px-4 py-8 lg:px-6 lg:py-12">
        <div className="flex flex-col items-start gap-3">
          <BackButton fallbackHref="/" />
          <Pill variant="tint">Transparansi Data</Pill>
          <h1 className="text-[24px] leading-8 font-semibold text-ink lg:text-[28px] lg:leading-9">
            {PRIVACY_LINK_LABEL}
          </h1>
          <p className="text-[14px] leading-[22px] text-muted lg:text-[15px]">
            {PRIVACY_PAGE_SUBTITLE}
          </p>
        </div>

        {/* 1. Data yang disimpan (7 kelompok data) */}
        <section aria-labelledby="privacy-page-data-groups">
          <Card size="lg" tone="surface" className="flex flex-col gap-5 p-5 lg:p-6">
            <PolicySectionHeader
              id="privacy-page-data-groups"
              icon="shield"
              title="Data yang Disimpan dan Tujuannya"
              description={PRIVACY_SETTINGS_LEAD}
            />

            <dl className="divide-y divide-border border-t border-border">
              {PRIVACY_DATA_GROUPS.map((group) => (
                <div
                  key={group.id}
                  className="grid grid-cols-1 gap-1 py-3.5 last:pb-0 sm:grid-cols-[220px_1fr] sm:gap-6"
                >
                  <dt className="text-[14px] leading-5 font-semibold text-ink">
                    {group.label}
                  </dt>
                  <dd className="text-[14px] leading-[22px] text-muted">
                    {group.purpose}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>
        </section>

        {/* 2. Batas akses & kepemilikan */}
        <section aria-labelledby="privacy-page-access">
          <Card size="lg" tone="surface" className="flex flex-col gap-5 p-5 lg:p-6">
            <PolicySectionHeader
              id="privacy-page-access"
              icon="lock"
              title="Batas Akses dan Kepemilikan Data"
              description="Aturan pembatasan akses yang diterapkan pada setiap catatan pribadimu."
            />

            <dl className="divide-y divide-border border-t border-border">
              {PRIVACY_ACCESS_RULES.map((rule) => (
                <div
                  key={rule.title}
                  className="grid grid-cols-1 gap-1 py-3.5 last:pb-0 sm:grid-cols-[220px_1fr] sm:gap-6"
                >
                  <dt className="text-[14px] leading-5 font-semibold text-ink">
                    {rule.title}
                  </dt>
                  <dd className="text-[14px] leading-[22px] text-muted">
                    {rule.detail}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>
        </section>

        {/* 3. Dua persetujuan pengguna */}
        <section aria-labelledby="privacy-page-consents">
          <Card size="lg" tone="surface" className="flex flex-col gap-5 p-5 lg:p-6">
            <PolicySectionHeader
              id="privacy-page-consents"
              icon="check_circle"
              title="Persetujuan yang Dapat Diatur Pengguna"
              description="Kedua persetujuan ini diminta saat pengaturan awal dan dapat diubah kapan saja di Pengaturan."
            />

            <dl className="divide-y divide-border border-t border-border">
              <div className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-[220px_1fr] sm:gap-6">
                <dt className="text-[14px] leading-5 font-semibold text-ink">
                  {PRIVACY_CONSENT_ITEMS.dataProcessing.title}
                </dt>
                <dd className="text-[14px] leading-[22px] text-muted">
                  {PRIVACY_CONSENT_ITEMS.dataProcessing.detail}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3.5 last:pb-0 sm:grid-cols-[220px_1fr] sm:gap-6">
                <dt className="text-[14px] leading-5 font-semibold text-ink">
                  {PRIVACY_CONSENT_ITEMS.notifications.title}
                </dt>
                <dd className="text-[14px] leading-[22px] text-muted">
                  {PRIVACY_CONSENT_ITEMS.notifications.detail}
                </dd>
              </div>
            </dl>
          </Card>
        </section>

        {/* 4. Kebijakan hapus permanen CON-20 */}
        <section aria-labelledby="privacy-page-deletion">
          <Card
            size="lg"
            tone="surface"
            className="flex flex-col gap-4 border-danger/40 p-5 lg:p-6"
          >
            <PolicySectionHeader
              id="privacy-page-deletion"
              icon="delete_forever"
              title={PRIVACY_DELETION_POLICY.title}
              description={PRIVACY_DELETION_POLICY.summary}
              tone="danger"
            />

            <ul className="list-disc space-y-2 border-t border-border pt-4 pl-5 text-[14px] leading-[22px] text-muted">
              {PRIVACY_DELETION_POLICY.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </Card>
        </section>
      </main>

      <footer className="w-full border-t border-border bg-surface">
        <div className="mx-auto flex w-full max-w-[832px] flex-col items-start justify-between gap-3 px-4 py-5 sm:flex-row sm:items-center lg:px-6">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] leading-5 font-medium text-ink hover:text-primary"
          >
            <MaterialIcon name="arrow_back" size={18} aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Link>
          <Link
            href="/settings"
            className="inline-flex min-h-[44px] items-center text-[14px] leading-5 font-medium text-primary underline underline-offset-4 hover:text-primary/80"
          >
            Pengaturan &amp; Privasi
          </Link>
        </div>
      </footer>
    </div>
  );
}
