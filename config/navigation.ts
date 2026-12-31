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
  KeyRound,
  Building2,
  Briefcase,
  Landmark,
  CalendarDays,
  Clock3,
  Wallet,
  Smartphone,
  ScrollText as PolicyIcon,
  ClipboardCheck,
  Fingerprint,
  UserCog,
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
      {
        label: "Employees",
        href: "/employees",
        icon: Users,
        children: [
          { label: "Categories", href: "/employee-categories" },
          { label: "Groups", href: "/employee-groups" },
          { label: "Employment Types", href: "/employment-types" },
          { label: "Employee Records", href: "/employee-records" },
          { label: "Assignments", href: "/employee-assignments" },
        ],
      },
      { label: "Locations", href: "/locations", icon: MapPin },
      {
        label: "Devices",
        href: "/devices",
        icon: MonitorSmartphone,
        children: [
          { label: "Device Models", href: "/device-models" },
          { label: "Device Credentials", href: "/device-credentials" },
          { label: "Device Events", href: "/device-events" },
          { label: "Firmware", href: "/firmware" },
        ],
      },
      { label: "Architecture", href: "/architecture", icon: LayoutGrid },
      {
        label: "Attendance",
        href: "/attendance",
        icon: CalendarCheck,
        children: [
          { label: "Live Feed", href: "/attendance/live" },
          { label: "Records", href: "/attendance/records" },
        ],
      },
      { label: "Visitor Management", href: "/visits", icon: UserPlus },
      { label: "Contractors", href: "/contractors", icon: Briefcase },
      { label: "Reception", href: "/reception", icon: ClipboardCheck },
    ],
  },
  {
    title: "Access & Security",
    items: [
      { label: "Access Control", href: "/access-control", icon: ShieldCheck },
      { label: "Users & Roles", href: "/users", icon: UserCog },
      { label: "API Clients", href: "/api-clients", icon: KeyRound },
      { label: "MFA & Sessions", href: "/mfa", icon: Fingerprint },
    ],
  },
  {
    title: "HR & Payroll",
    items: [
      { label: "Shifts", href: "/shifts", icon: Clock3 },
      { label: "Leave", href: "/leave", icon: CalendarDays },
      { label: "Holidays", href: "/holidays", icon: Landmark },
      { label: "Payroll", href: "/payroll", icon: Wallet },
      { label: "Mobile Visits", href: "/mobile-visits", icon: Smartphone },
      { label: "Company Policies", href: "/company-policies", icon: PolicyIcon },
    ],
  },
  {
    title: "Organisation",
    items: [
      { label: "Tenants", href: "/tenants", icon: Building2 },
      { label: "Cost Centres", href: "/cost-centres", icon: Landmark },
    ],
  },
  {
    items: [
      { label: "Security", href: "/security", icon: ShieldCheck },
      { label: "Reports", href: "/reports", icon: FileBarChart2 },
      { label: "Logs", href: "/logs", icon: ScrollText },
      { label: "Sync Status", href: "/sync-status", icon: RefreshCw },
      { label: "Settings", href: "/settings", icon: Settings },
    ],
  },
];
