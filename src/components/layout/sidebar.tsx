import Image from "next/image";
import Link from "next/link";
import { NavItem } from "@/components/layout/nav-item";
import {
  CONTENT_MANAGER_NAV,
  STUDENT_BOTTOM_NAV_SETTING,
  STUDENT_MAIN_NAV,
  STUDENT_SUPPORT_NAV,
} from "@/components/layout/nav-config";

type SidebarProps = {
  role?: "student" | "content-manager";
};

export function Sidebar({ role = "student" }: SidebarProps) {
  const isContentManager = role === "content-manager";

  return (
    <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[240px] lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-border lg:bg-surface lg:p-4">
      <div className="flex w-full flex-col gap-6">
        <Link
          href={isContentManager ? "/content" : "/dashboard"}
          className="flex h-12 w-full items-center gap-2 px-2 py-1"
        >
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
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[16px] leading-6 font-semibold text-ink">
              MindSpace
            </span>
            <span className="truncate text-[12px] leading-4 font-medium tracking-[0.12px] text-muted">
              {isContentManager ? "Content Manager" : "Campus Rhythm"}
            </span>
          </div>
        </Link>

        {isContentManager ? (
          <nav aria-label="Navigasi Pengelola Konten" className="flex w-full flex-col gap-1">
            {CONTENT_MANAGER_NAV.map((item) => (
              <NavItem key={item.href} {...item} />
            ))}
          </nav>
        ) : (
          <>
            <nav aria-label="Navigasi Utama" className="flex w-full flex-col gap-1">
              {STUDENT_MAIN_NAV.map((item) => (
                <NavItem key={item.href} {...item} />
              ))}
            </nav>

            <div className="flex w-full flex-col gap-1 pt-2">
              <div className="mb-2 h-px w-full bg-border" />
              <p className="px-4 pb-1 text-[12px] leading-4 font-medium tracking-[0.12px] text-muted">
                Pendukung
              </p>
              <nav aria-label="Navigasi Pendukung" className="flex w-full flex-col gap-1">
                {STUDENT_SUPPORT_NAV.map((item) => (
                  <NavItem key={item.href} {...item} />
                ))}
              </nav>
            </div>
          </>
        )}
      </div>

      {!isContentManager ? (
        <div className="flex w-full flex-col gap-2 pt-4">
          <div className="h-px w-full bg-border" />
          <NavItem {...STUDENT_BOTTOM_NAV_SETTING} />
        </div>
      ) : null}
    </aside>
  );
}
