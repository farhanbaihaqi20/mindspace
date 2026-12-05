import { logoutAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Pill } from "@/components/ui/pill";

type HeaderProps = {
  dateLabel?: string;
  timezoneLabel?: string;
  userName?: string;
  userInitials?: string;
  compactDateLabel?: string;
  mode?: "student" | "content-manager";
  showLogout?: boolean;
};

export function Header({
  dateLabel = "Sabtu, 5 Des 2026",
  timezoneLabel = "Asia/Jakarta",
  userName = "Mahasiswa",
  userInitials = "MS",
  compactDateLabel = "Sab, 5 Des",
  mode = "student",
  showLogout = true,
}: HeaderProps) {
  const isContentManager = mode === "content-manager";

  return (
    <header className="w-full shrink-0 border-b border-border bg-surface">
      {/* Desktop Header */}
      <div className="hidden h-[68px] w-full items-center justify-between px-8 lg:flex">
        <div className="flex items-center gap-4">
          <p className="text-[14px] leading-5 font-medium text-ink">
            {isContentManager ? "Role: Content Manager (Opsional)" : dateLabel}
          </p>
          {!isContentManager ? <Pill>{timezoneLabel}</Pill> : null}
        </div>
        <div className="flex items-center justify-end gap-2">
          {isContentManager ? (
            <Pill variant="tint">Akses Check-in Pribadi: Diblokir</Pill>
          ) : (
            <div className="flex h-11 items-center gap-2 px-2">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-tint text-[12px] leading-4 font-medium text-primary">
                {userInitials}
              </div>
              <span className="text-[14px] leading-5 font-medium text-ink">
                {userName}
              </span>
            </div>
          )}
          {showLogout ? (
            <form action={logoutAction}>
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="h-9 px-3"
              >
                <MaterialIcon name="logout" size={18} />
                <span>Keluar</span>
              </Button>
            </form>
          ) : null}
        </div>
      </div>

      {/* Mobile Header */}
      <div className="flex h-[60px] w-full items-center justify-between px-4 lg:hidden">
        <div className="flex flex-col">
          <span className="text-[16px] leading-6 font-semibold text-ink">
            MindSpace
          </span>
          <span className="text-[12px] leading-4 font-medium tracking-[0.12px] text-muted">
            {isContentManager
              ? "Content Manager"
              : `${compactDateLabel} · ${timezoneLabel}`}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-tint text-[12px] leading-4 font-medium text-primary">
            {isContentManager ? "CM" : userInitials}
          </div>
          {showLogout ? (
            <form action={logoutAction}>
              <Button
                type="submit"
                variant="outline"
                size="icon"
                aria-label="Keluar"
                title="Keluar"
              >
                <MaterialIcon name="logout" size={20} />
              </Button>
            </form>
          ) : null}
        </div>
      </div>
    </header>
  );
}
