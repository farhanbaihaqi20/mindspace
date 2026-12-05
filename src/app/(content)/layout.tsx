import * as React from "react";
import { AppShell } from "@/components/layout/app-shell";

export default function ContentManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell role="content-manager">{children}</AppShell>;
}
