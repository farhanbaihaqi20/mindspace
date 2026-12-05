export type NavItemConfig = {
  label: string;
  href: string;
  icon: string;
};

export const STUDENT_MAIN_NAV: NavItemConfig[] = [
  { label: "Dashboard", href: "/dashboard", icon: "home" },
  { label: "Daily Check-in", href: "/checkin", icon: "self_improvement" },
  { label: "Tugas", href: "/tasks", icon: "check_circle" },
  { label: "Adaptive Planner", href: "/planner", icon: "event_note" },
  { label: "Focus & Recovery", href: "/focus", icon: "timer" },
  { label: "Weekly Insight", href: "/insights", icon: "insights" },
];

export const STUDENT_SUPPORT_NAV: NavItemConfig[] = [
  { label: "Digital Balance", href: "/digital-balance", icon: "devices" },
  { label: "Resource Center", href: "/resources", icon: "menu_book" },
];

export const STUDENT_BOTTOM_NAV_SETTING: NavItemConfig = {
  label: "Pengaturan",
  href: "/settings",
  icon: "settings",
};

export const MOBILE_BOTTOM_NAV: NavItemConfig[] = [
  { label: "Beranda", href: "/dashboard", icon: "home" },
  { label: "Tugas", href: "/tasks", icon: "check_circle" },
  { label: "Pengaturan", href: "/settings", icon: "settings" },
];

export const CONTENT_MANAGER_NAV: NavItemConfig[] = [
  { label: "Resource Center", href: "/resources", icon: "menu_book" },
  { label: "Kelola Konten", href: "/content", icon: "edit_note" },
];
