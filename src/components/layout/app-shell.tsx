import * as React from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/app-header";
import { BottomNavigation } from "@/components/layout/bottom-navigation";

type AppShellProps = {
  children: React.ReactNode;
  role?: "student" | "content-manager";
};

export function AppShell({ children, role = "student" }: AppShellProps) {
  return (
    <div className="flex min-h-screen w-full bg-background text-ink">
      <Sidebar role={role} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header mode={role} />
        <main className="mx-auto w-full max-w-[1152px] flex-1 p-4 pb-24 lg:p-8 lg:pb-8">
          {children}
        </main>
      </div>
      {role === "student" ? <BottomNavigation /> : null}
    </div>
  );
}
