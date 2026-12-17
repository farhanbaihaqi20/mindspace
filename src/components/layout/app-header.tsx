import { Pill } from "@/components/ui/pill";
import { UserMenu } from "@/components/layout/user-menu";

type HeaderProps = {
  dateLabel?: string;
  timezoneLabel?: string;
  userName?: string;
  userInitials?: string;
  userEmail?: string;
  compactDateLabel?: string;
  mode?: "student" | "content-manager";
  showLogout?: boolean;
};

export function Header({
  dateLabel = "",
  timezoneLabel = "",
  userName = "Mahasiswa",
  userInitials = "MS",
  userEmail,
  compactDateLabel = "",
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
          {!isContentManager && timezoneLabel ? <Pill>{timezoneLabel}</Pill> : null}
        </div>
        <div className="flex items-center justify-end gap-2">
          {isContentManager ? (
            <Pill variant="tint">Akses Check-in Pribadi: Diblokir</Pill>
          ) : null}
          <UserMenu
            userName={userName}
            userInitials={userInitials}
            userEmail={userEmail}
            mode={mode}
            showLogout={showLogout}
          />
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
              : [compactDateLabel, timezoneLabel].filter(Boolean).join(" · ")}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <UserMenu
            userName={userName}
            userInitials={userInitials}
            userEmail={userEmail}
            mode={mode}
            showLogout={showLogout}
            compact
          />
        </div>
      </div>
    </header>
  );
}
