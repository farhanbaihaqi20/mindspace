"use client";

import * as React from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import { logoutAction } from "@/lib/auth/actions";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

type UserMenuProps = {
  userName: string;
  userInitials: string;
  userEmail?: string;
  mode?: "student" | "content-manager";
  showLogout?: boolean;
  compact?: boolean;
};

function LogoutSubmitItem() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      role="menuitem"
      disabled={pending}
      aria-busy={pending || undefined}
      className="flex min-h-[40px] w-full cursor-pointer items-center gap-2.5 rounded-[8px] px-3 py-2 text-left text-[14px] leading-5 font-medium text-danger transition-colors hover:bg-danger/10 focus-visible:bg-danger/10 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? (
        <Spinner size={18} />
      ) : (
        <MaterialIcon name="logout" size={18} className="shrink-0" />
      )}
      <span>{pending ? "Keluar..." : "Keluar"}</span>
    </button>
  );
}

export function UserMenu({
  userName,
  userInitials,
  userEmail,
  mode = "student",
  showLogout = true,
  compact = false,
}: UserMenuProps) {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuId = React.useId();

  const isContentManager = mode === "content-manager";
  const displayInitials = isContentManager ? "CM" : userInitials;
  const displayName = isContentManager ? "Content Manager" : userName;

  React.useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent | TouchEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!showLogout && isContentManager) {
    return (
      <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-tint text-[12px] leading-4 font-medium text-primary">
        CM
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={compact ? `Menu akun ${displayName}` : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "inline-flex cursor-pointer items-center justify-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
          compact
            ? "size-11 rounded-full border border-border bg-tint text-[12px] leading-4 font-medium text-primary hover:bg-tint/80"
            : "h-11 gap-2 rounded-control px-2 text-ink hover:bg-tint/50",
          open && !compact && "bg-tint/60",
          open && compact && "ring-2 ring-primary/30",
        )}
      >
        {compact ? (
          <span>{displayInitials}</span>
        ) : (
          <>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-tint text-[12px] leading-4 font-medium text-primary">
              {displayInitials}
            </span>
            <span className="max-w-[160px] truncate text-[14px] leading-5 font-medium text-ink">
              {displayName}
            </span>
            <MaterialIcon
              name="expand_more"
              size={18}
              className={cn(
                "text-muted transition-transform duration-150",
                open && "rotate-180",
              )}
            />
          </>
        )}
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label="Menu akun"
          className="absolute right-0 z-50 mt-2 w-60 origin-top-right rounded-control border border-border bg-surface p-1.5 shadow-md"
        >
          <div className="px-3 py-2">
            <p className="truncate text-[14px] leading-5 font-semibold text-ink">
              {displayName}
            </p>
            {userEmail ? (
              <p className="truncate text-[12px] leading-4 text-muted">
                {userEmail}
              </p>
            ) : null}
          </div>

          <div className="my-1 h-px w-full bg-border" />

          {!isContentManager ? (
            <>
              <Link
                href="/settings"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-[8px] px-3 py-2 text-[14px] leading-5 font-medium text-ink transition-colors hover:bg-tint/50 focus-visible:bg-tint/50 focus-visible:outline-none"
              >
                <MaterialIcon
                  name="settings"
                  size={18}
                  className="shrink-0 text-muted"
                />
                <span>Pengaturan &amp; Privasi</span>
              </Link>
              {showLogout ? <div className="my-1 h-px w-full bg-border" /> : null}
            </>
          ) : null}

          {showLogout ? (
            <form action={logoutAction}>
              <LogoutSubmitItem />
            </form>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
