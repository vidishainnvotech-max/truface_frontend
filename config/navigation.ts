import {
  LayoutDashboard,
  LayoutGrid,
  Users,
  MapPin,
  MonitorSmartphone,
  CalendarCheck,
  UserPlus,
  ShieldCheck,
  FileBarChart2,
  ScrollText,
  RefreshCw,
  Settings,
} from "lucide-react";
import type { NavSection } from "@/types/navigation";

export const APP_NAME = "TRUFACE";
export const APP_SHORT_NAME = "TF";
export const APP_TAGLINE = "Admin Portal";

export const defaultUser = { name: "Aryan Sharma", role: "Super Admin", avatar: null };

export const navigation: NavSection[] = [
  {
    items: [
      { label: "Dashboard", href: "/admin-dashboard", icon: LayoutDashboard },
      { label: "Employees", href: "/employees", icon: Users, children: [{ label: "Categories", href: "/employee-categories" }, { label: "Groups", href: "/employee-groups" }] },
      { label: "Locations", href: "/locations", icon: MapPin },
      { label: "Devices", href: "/devices", icon: MonitorSmartphone },
      { label: "Architecture", href: "/architecture", icon: LayoutGrid },
      { label: "Attendance", href: "/attendance", icon: CalendarCheck, children: [{ label: "Live Feed", href: "/attendance/live" }, { label: "Records", href: "/attendance/records" }] },
      { label: "Visitor Management", href: "/visits", icon: UserPlus },
      { label: "Security", href: "/security", icon: ShieldCheck },
      { label: "Reports", href: "/reports", icon: FileBarChart2 },
      { label: "Logs", href: "/logs", icon: ScrollText },
      { label: "Sync Status", href: "/sync-status", icon: RefreshCw },
      { label: "Settings", href: "/settings", icon: Settings },
    ],
  },
];
