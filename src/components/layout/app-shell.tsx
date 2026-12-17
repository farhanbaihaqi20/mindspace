import * as React from "react";
import { formatInTimeZone } from "date-fns-tz";
import { id as idLocale } from "date-fns/locale";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/app-header";
import { BottomNavigation } from "@/components/layout/bottom-navigation";
import { isValidIanaTimezone } from "@/lib/profile/constants";

type AppShellProps = {
  children: React.ReactNode;
  role?: "student" | "content-manager";
  userName?: string;
  userInitials?: string;
  userEmail?: string;
  timezoneLabel?: string;
  dateLabel?: string;
  compactDateLabel?: string;
};

function formatHeaderDatesFromTimezone(timezone?: string): {
  timezoneLabel: string;
  dateLabel: string;
  compactDateLabel: string;
} {
  const trimmedTimezone = timezone?.trim() ?? "";
  if (!trimmedTimezone || !isValidIanaTimezone(trimmedTimezone)) {
    return {
      timezoneLabel: "",
      dateLabel: "",
      compactDateLabel: "",
    };
  }

  try {
    const now = new Date();
    return {
      timezoneLabel: trimmedTimezone,
      dateLabel: formatInTimeZone(now, trimmedTimezone, "EEEE, d MMM yyyy", {
        locale: idLocale,
      }),
      compactDateLabel: formatInTimeZone(now, trimmedTimezone, "EEE, d MMM", {
        locale: idLocale,
      }),
    };
  } catch {
    return {
      timezoneLabel: "",
      dateLabel: "",
      compactDateLabel: "",
    };
  }
}

export function AppShell({
  children,
  role = "student",
  userName,
  userInitials,
  userEmail,
  timezoneLabel,
  dateLabel,
  compactDateLabel,
}: AppShellProps) {
  const formatted = formatHeaderDatesFromTimezone(timezoneLabel);

  return (
    <div className="flex min-h-screen w-full bg-background text-ink">
      <Sidebar role={role} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          mode={role}
          userName={userName}
          userInitials={userInitials}
          userEmail={userEmail}
          dateLabel={dateLabel ?? formatted.dateLabel}
          compactDateLabel={compactDateLabel ?? formatted.compactDateLabel}
          timezoneLabel={formatted.timezoneLabel}
        />
        <main className="mx-auto w-full max-w-[1152px] flex-1 p-4 pb-24 lg:p-8 lg:pb-8">
          {children}
        </main>
      </div>
      {role === "student" ? <BottomNavigation /> : null}
    </div>
  );
}
