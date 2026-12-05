"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MaterialIcon } from "@/components/ui/material-icon";
import { MOBILE_BOTTOM_NAV } from "@/components/layout/nav-config";
import { cn } from "@/lib/utils";

export function BottomNavigation() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi Bawah"
      className="fixed inset-x-0 bottom-0 z-30 grid h-[68px] grid-cols-3 border-t border-border bg-surface lg:hidden"
    >
      {MOBILE_BOTTOM_NAV.map((item) => {
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 py-2.5 transition-colors",
              isActive ? "text-primary" : "text-muted hover:text-ink",
            )}
          >
            <MaterialIcon name={item.icon} size={22} />
            <span className="text-[12px] leading-4 font-medium tracking-[0.12px]">
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
