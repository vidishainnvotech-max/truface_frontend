import type { SelectOption } from "@/types/ui";
import type { Tone } from "@/types/common";
import type { AuditCategory, AuditResult, AuditRole } from "@/types/audit";

/* ---------- Audit log filters ---------- */

export type AuditDateRangeFilter = "24h" | "7d" | "30d";

export const auditDateRangeOptions: SelectOption<AuditDateRangeFilter>[] = [
  { label: "Today (Last 24h)", value: "24h" },
  { label: "Last 7 Days", value: "7d" },
  { label: "Last 30 Days", value: "30d" },
];

export type AuditActorFilter = "all" | AuditRole;

export const auditActorOptions: SelectOption<AuditActorFilter>[] = [
  { label: "All System Admins", value: "all" },
  { label: "Super Admins", value: "super-admin" },
  { label: "Automation Tools", value: "automation" },
  { label: "Tech Ops Leads", value: "tech-ops" },
  { label: "HR Operations", value: "hr-operations" },
];

export type AuditActionFilter = "all" | AuditCategory;

export const auditActionOptions: SelectOption<AuditActionFilter>[] = [
  { label: "All Database Mutations", value: "all" },
  { label: "Database & Sync", value: "database" },
  { label: "Configuration", value: "configuration" },
  { label: "Biometrics", value: "biometrics" },
  { label: "Compliance & Exports", value: "compliance" },
  { label: "Attendance", value: "attendance" },
  { label: "Device Management", value: "device" },
];

/* ---------- Label / tone meta ---------- */

export const auditRoleMeta: Record<AuditRole, string> = {
  "super-admin": "Super Admin",
  automation: "Automation Tool",
  "tech-ops": "Tech Ops Lead",
  "hr-operations": "HR Operations",
};

export const auditResultMeta: Record<AuditResult, { label: string; tone: Tone }> = {
  success: { label: "Success", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
};
