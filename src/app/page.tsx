import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { cn } from "@/lib/utils";

const LANDING_FEATURES = [
  {
    icon: "self_improvement",
    title: "Daily Check-in Sukarela",
    mobileTitle: "Daily Check-in",
    description:
      "Catat mood, energi, stres, fokus, dan durasi tidur opsional sebagai refleksi subjektif—bukan skor klinis. Bisa dilewati kapan saja.",
    mobileDescription:
      "Refleksi singkat mood, energi, stres, dan fokus yang bisa dilewati kapan saja.",
  },
  {
    icon: "event_note",
    title: "Adaptive Planner Transparan",
    mobileTitle: "Adaptive Planner",
    description:
      "Menyusun draft jadwal berdasarkan tenggat, waktu tersedia, dan kapasitasmu, lengkap dengan alasan rekomendasi dan informasi konflik waktu.",
    mobileDescription:
      "Draft jadwal beserta alasan penempatan dan peringatan konflik waktu.",
  },
  {
    icon: "timer",
    title: "Focus & Recovery Timer",
    mobileTitle: "Focus & Recovery",
    description:
      "Timer tenang dengan fase fokus dan pemulihan bersama MORI. Sesi selesai tidak otomatis menutup tugas sebelum kamu mengonfirmasinya.",
    mobileDescription: "Sesi fokus dan pemulihan yang tenang bersama MORI.",
  },
  {
    icon: "insights",
    title: "Weekly Personal Insight",
    mobileTitle: "Weekly Insight",
    description:
      "Ringkasan deskriptif atas pola check-in, penyelesaian tugas, dan sesi fokus dengan cakupan data yang jujur—tanpa diagnosis.",
    mobileDescription:
      "Pola aktivitas deskriptif selama 7 hari tanpa label klinis.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-background text-ink">
      {/* Header */}
      <header className="w-full border-b border-border bg-surface">
        <div className="mx-auto flex h-[60px] w-full max-w-[1152px] items-center justify-between px-4 lg:h-[72px] lg:px-8">
          <Link href="/" className="flex items-center gap-2">
            <div className="hidden size-9 items-center justify-center rounded-control border border-border bg-tint lg:flex">
              <div className="relative size-8 overflow-hidden rounded-full border border-border bg-surface">
                <Image
                  src="/assets/mori/mori-wave.png"
                  alt="Maskot MORI MindSpace"
                  width={32}
                  height={32}
                  className="size-full object-cover"
                  priority
                />
              </div>
            </div>
            <div className="relative size-8 overflow-hidden rounded-full border border-border bg-surface lg:hidden">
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
              <span className="hidden text-[12px] leading-4 font-medium tracking-[0.12px] text-muted lg:block">
                Campus Rhythm
              </span>
            </div>
          </Link>

          <nav
            aria-label="Navigasi Landing"
            className="hidden items-center gap-6 text-[14px] leading-5 font-medium text-ink lg:flex"
          >
            <a href="#cara-kerja" className="transition-colors hover:text-primary">
              Cara Kerja
            </a>
            <a href="#fitur-utama" className="transition-colors hover:text-primary">
              Fitur Utama
            </a>
            <a
              href="#prinsip-privasi"
              className="transition-colors hover:text-primary"
            >
              Prinsip &amp; Privasi
            </a>
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <Link
              href="/login"
              className={buttonVariants({ variant: "outline" })}
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className={buttonVariants({ variant: "primary", size: "lg" })}
            >
              Daftar Gratis
            </Link>
          </div>

          <Link
            href="/login"
            className="inline-flex h-11 items-center px-4 text-[14px] leading-5 font-medium text-primary lg:hidden"
          >
            Masuk
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section
          id="cara-kerja"
          className="mx-auto flex w-full max-w-[1152px] flex-col gap-6 px-4 py-6 lg:flex-row lg:items-start lg:gap-8 lg:px-8 lg:py-16"
        >
          <div className="flex flex-1 flex-col gap-4 lg:gap-6">
            <div className="hidden h-8 w-fit items-center gap-2 rounded-control border border-border bg-tint px-4 lg:inline-flex">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              <span className="text-[12px] leading-4 font-medium text-ink">
                Wellbeing-Aware Productivity untuk Mahasiswa
              </span>
            </div>

            <Badge
              variant="todo"
              className="w-fit bg-tint tracking-[0.12px] lg:hidden"
            >
              Campus Rhythm · Untuk Mahasiswa
            </Badge>

            <h1 className="text-[32px] leading-10 font-bold tracking-[-0.64px] text-ink lg:text-[44px] lg:leading-[52px] lg:tracking-[-0.88px]">
              Find Your Rhythm, Not Just Your Deadline.
            </h1>

            <p className="hidden text-[16px] leading-6 font-normal text-muted lg:block">
              MindSpace membantu mahasiswa menyusun jadwal kuliah, organisasi,
              dan tugas secara realistis—menyesuaikan rencana dengan energi
              harianmu, bukan memaksamu mengejar target tanpa jeda.
            </p>
            <p className="text-[14px] leading-[22px] font-normal text-muted lg:hidden">
              Atur tugas kuliah dan kegiatan kampus selaras dengan energi
              harianmu—dengan jadwal adaptif yang menghargai jeda.
            </p>

            <div className="hidden items-center gap-4 lg:flex">
              <Link
                href="/register"
                className={buttonVariants({ variant: "primary", size: "lg" })}
              >
                <span>Mulai Atur Ritmemu</span>
                <MaterialIcon name="arrow_forward" size={18} />
              </Link>
              <Link
                href="/login"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                Sudah Punya Akun
              </Link>
            </div>

            <p className="hidden text-[14px] leading-[22px] text-muted lg:block">
              Gratis untuk mahasiswa · Check-in bersifat sukarela · Rekomendasi
              selalu bisa kamu edit atau tolak.
            </p>
          </div>

          {/* Desktop Preview Card */}
          <Card
            size="lg"
            tone="surface"
            className="hidden w-full max-w-[442px] shrink-0 flex-col gap-4 p-6 lg:flex"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-full border border-border bg-tint/40">
                    <Image
                      src="/assets/mori/mori-wave.png"
                      alt="Maskot MORI menyapa"
                      width={56}
                      height={56}
                      className="size-full object-cover"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[12px] leading-4 font-medium tracking-[0.12px] text-muted uppercase">
                      SENIN · 09.00 WIB
                    </span>
                    <span className="text-[16px] leading-6 font-semibold text-ink">
                      Ritme Hari Ini
                    </span>
                  </div>
                </div>
                <Badge variant="inProgress" className="tracking-[0.12px]">
                  Draft Siap
                </Badge>
              </div>
              <div className="h-px w-full bg-border" />
            </div>

            <div className="flex items-start gap-2 rounded-control bg-tint p-4">
              <MaterialIcon name="eco" size={20} className="mt-0.5 text-primary" />
              <p className="text-[14px] leading-[22px] text-ink">
                “Kamu melaporkan energi sedang hari ini. Kami menyisipkan jeda
                15 menit setelah sesi skripsi.”
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3 rounded-control border border-border bg-background p-4">
                <div className="flex flex-col">
                  <span className="text-[14px] leading-5 font-medium text-ink">
                    Revisi Bab 2 Metodologi
                  </span>
                  <span className="text-[12px] leading-4 font-medium text-muted">
                    09.30 – 10.30 · 60 menit
                  </span>
                </div>
                <Badge variant="outline" className="tracking-[0.12px]">
                  Fokus
                </Badge>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-control border border-border bg-sand/50 p-4">
                <div className="flex flex-col">
                  <span className="text-[14px] leading-5 font-medium text-ink">
                    Pemulihan
                  </span>
                  <span className="text-[12px] leading-4 font-medium text-muted">
                    10.30 – 10.45 · 15 menit
                  </span>
                </div>
                <Badge variant="outlineDanger" className="tracking-[0.12px]">
                  Istirahat
                </Badge>
              </div>
            </div>
          </Card>

          {/* Mobile MORI Preview Card */}
          <Card
            size="lg"
            tone="surface"
            className="flex items-center gap-4 p-4 lg:hidden"
          >
            <div className="relative size-16 shrink-0 overflow-hidden rounded-full border border-border bg-tint/40">
              <Image
                src="/assets/mori/mori-wave.png"
                alt="Maskot MORI menyapa"
                width={64}
                height={64}
                className="size-full object-cover"
              />
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="text-[16px] leading-6 font-semibold text-ink">
                Ritme yang realistis
              </h2>
              <p className="text-[14px] leading-[22px] text-muted">
                Check-in sukarela, draft jadwal transparan, dan timer fokus
                tanpa tekanan.
              </p>
            </div>
          </Card>
        </section>

        {/* Features Section */}
        <section
          id="fitur-utama"
          className="w-full lg:border-t lg:border-border lg:bg-surface"
        >
          <div className="mx-auto flex w-full max-w-[1152px] flex-col gap-2 px-4 lg:gap-8 lg:px-8 lg:py-12">
            <div className="hidden max-w-[672px] flex-col gap-2 lg:flex">
              <h2 className="text-[28px] leading-9 font-semibold tracking-[-0.42px] text-ink">
                Satu alur tenang dari refleksi hingga evaluasi
              </h2>
              <p className="text-[14px] leading-[22px] text-muted">
                Dirancang untuk menyeimbangkan beban akademik, organisasi, dan
                kebutuhan istirahat tanpa tekanan produktivitas berlebihan.
              </p>
            </div>

            <h2 className="text-[18px] leading-[26px] font-semibold text-ink lg:hidden">
              Pendekatan MindSpace
            </h2>

            <div className="grid grid-cols-1 gap-2 lg:grid-cols-2 lg:gap-6">
              {LANDING_FEATURES.map((feature) => (
                <Card
                  key={feature.title}
                  size="lg"
                  className="flex items-start gap-4 bg-surface p-4 lg:bg-background lg:p-6"
                >
                  <MaterialIcon
                    name={feature.icon}
                    size={24}
                    className="mt-0.5 text-primary"
                  />
                  <div className="flex flex-col gap-1">
                    <h3 className="text-[16px] leading-6 font-semibold text-ink lg:text-[18px] lg:leading-[26px]">
                      <span className="hidden lg:inline">{feature.title}</span>
                      <span className="lg:hidden">{feature.mobileTitle}</span>
                    </h3>
                    <p className="hidden text-[14px] leading-[22px] text-muted lg:block">
                      {feature.description}
                    </p>
                    <p className="text-[14px] leading-[22px] text-muted lg:hidden">
                      {feature.mobileDescription}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Privacy Banner */}
        <section
          id="prinsip-privasi"
          className="mx-auto w-full max-w-[1152px] px-4 py-6 lg:px-8 lg:py-12"
        >
          <Card
            size="lg"
            tone="tint"
            className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:p-8"
          >
            <div className="flex max-w-[680px] flex-col gap-2">
              <h2 className="hidden text-[22px] leading-7 font-semibold tracking-[-0.22px] text-ink lg:block">
                Wellbeing-Aware Productivity, Bukan Alat Diagnosis
              </h2>
              <p className="hidden text-[14px] leading-[22px] text-ink lg:block">
                MindSpace bukan aplikasi rumah sakit, terapi, atau layanan
                krisis. Data refleksi pribadimu hanya milikmu—tidak ada
                dashboard pemantauan kampus atau papan peringkat yang
                membandingkanmu dengan mahasiswa lain.
              </p>
              <p className="text-[14px] leading-[22px] text-ink lg:hidden">
                MindSpace bukan alat diagnosis atau terapi. Data refleksimu
                bersifat pribadi dan sepenuhnya dalam kendalimu.
              </p>
            </div>

            <Link
              href="/register"
              className={cn(
                buttonVariants({ variant: "primary", size: "lg" }),
                "hidden shrink-0 lg:inline-flex",
              )}
            >
              Buat Akun Mahasiswa
            </Link>
          </Card>
        </section>
      </main>

      {/* Desktop Footer */}
      <footer className="hidden w-full border-t border-border bg-surface lg:block">
        <div className="mx-auto flex w-full max-w-[1152px] items-center justify-between gap-8 p-8">
          <div className="flex flex-col">
            <span className="text-[16px] leading-6 font-semibold text-ink">
              MindSpace / Campus Rhythm
            </span>
            <span className="text-[14px] leading-[22px] text-muted">
              Find Your Rhythm, Not Just Your Deadline.
            </span>
          </div>
          <p className="max-w-[448px] text-[14px] leading-[22px] text-muted">
            Privasi terjaga: refleksi harian bersifat privat dan dapat dihapus
            kapan saja melalui Pengaturan.
          </p>
        </div>
      </footer>

      {/* Mobile Bottom Action Bar */}
      <div className="sticky inset-x-0 bottom-0 z-20 flex items-center gap-2 border-t border-border bg-surface px-4 py-2 lg:hidden">
        <Link
          href="/login"
          className={cn(buttonVariants({ variant: "outline" }), "flex-1")}
        >
          Masuk
        </Link>
        <Link
          href="/register"
          className={cn(buttonVariants({ variant: "primary" }), "flex-[1.4]")}
        >
          Daftar Gratis
        </Link>
      </div>
    </div>
  );
}
