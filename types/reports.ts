export type ReportFrequency = "daily" | "weekly" | "monthly" | "on-demand";

export interface ReportCard {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  frequency: string;
  lastGenerated: string;
}

export type ExportStatus = "ready" | "processing" | "failed";

export interface ExportRecord {
  id: string;
  filename: string;
  generatedBy: string;
  format: string;
  fileSize: string;
  status: ExportStatus;
}

/* ---------- Daily report ---------- */

export type LineFeedMethod = "face" | "rfid" | "fingerprint" | "none";
export type LineFeedStatus = "on-time" | "late" | "absent";

export interface LineFeedRow {
  id: string;
  employeeName: string;
  employeeId: string;
  department: string;
  checkIn: string;
  checkOut: string;
  method: LineFeedMethod;
  status: LineFeedStatus;
}

export interface DepartmentShare {
  label: string;
  pct: number;
  count: number;
  color: string;
}

/* ---------- Monthly report ---------- */

export interface NamedShare {
  label: string;
  staff: number;
  pct: number;
  color: string;
}

export interface LocationYield {
  label: string;
  pct: number;
  color: string;
}

/* ---------- Employee report ---------- */

export type RecentLogMethod = "face" | "rfid" | "fingerprint" | null;

export interface RecentLogRow {
  date: string;
  checkIn: string;
  checkOut: string;
  duration: string;
  method: RecentLogMethod;
  status: "success" | "absent";
}

/* ---------- Location report ---------- */

export interface IotNodeRow {
  id: string;
  device: string;
  location: string;
  state: "online" | "offline";
  confidence: string;
}
