export type AuditResult = "success" | "failed";
export type AuditRole = "super-admin" | "automation" | "tech-ops" | "hr-operations";
export type AuditCategory =
  | "database"
  | "configuration"
  | "biometrics"
  | "compliance"
  | "attendance"
  | "device";

export interface AuditLogRow {
  id: string;
  time: string;
  actor: string;
  role: AuditRole;
  action: string;
  target: string;
  location: string;
  result: AuditResult;
  category: AuditCategory;
}
