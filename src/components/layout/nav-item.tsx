"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MaterialIcon } from "@/components/ui/material-icon";
import { cn } from "@/lib/utils";

type NavItemProps = {
  label: string;
  href: string;
  icon: string;
  active?: boolean;
};

export function NavItem({ label, href, icon, active }: NavItemProps) {
  const pathname = usePathname();
  const isActive =
    active ?? (pathname === href || pathname.startsWith(`${href}/`));

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex h-11 w-full items-center gap-2 rounded-control px-4 text-[14px] leading-5 font-medium transition-colors",
        isActive
          ? "bg-primary text-white"
          : "text-ink hover:bg-tint/60",
      )}
    >
      <MaterialIcon name={icon} size={20} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
    </Link>
  );
}
