import type { SelectOption } from "@/types/ui";
import type { Tone } from "@/types/common";
import type { LineFeedMethod, LineFeedStatus, RecentLogMethod } from "@/types/reports";

/* ---------- Report filters ---------- */

export type EmployeeFilter = "rajesh" | "amit" | "priya" | "vikram";

export const reportEmployeeOptions: SelectOption<EmployeeFilter>[] = [
  { label: "Rajesh Kumar [TF-1042]", value: "rajesh" },
  { label: "Amit Sharma [TF-1088]", value: "amit" },
  { label: "Priya Patel [TF-1120]", value: "priya" },
  { label: "Vikram Singh [TF-1049]", value: "vikram" },
];

export type TimeWindowFilter = "30d" | "7d" | "90d";

export const timeWindowOptions: SelectOption<TimeWindowFilter>[] = [
  { label: "Last 30 Days (Oct 24)", value: "30d" },
  { label: "Last 7 Days (Oct 24)", value: "7d" },
  { label: "Last 90 Days (Oct 24)", value: "90d" },
];

export type LocationHubFilter = "pune" | "mumbai" | "chennai" | "noida";

export const locationHubOptions: SelectOption<LocationHubFilter>[] = [
  { label: "Pune Manufacturing Hub (SM Lines)", value: "pune" },
  { label: "Mumbai HQ", value: "mumbai" },
  { label: "Chennai Hub", value: "chennai" },
  { label: "Noida R&D Campus", value: "noida" },
];

export type ReportTimeframeFilter = "30d" | "7d" | "90d";

export const reportTimeframeOptions: SelectOption<ReportTimeframeFilter>[] = [
  { label: "Last 30 Days (Oct 24)", value: "30d" },
  { label: "Last 7 Days (Oct 24)", value: "7d" },
  { label: "Last 90 Days (Oct 24)", value: "90d" },
];

/* ---------- Label / tone meta ---------- */

export const lineStatusMeta: Record<LineFeedStatus, { label: string; tone: Tone }> = {
  "on-time": { label: "On Time", tone: "success" },
  late: { label: "Late Entry", tone: "warning" },
  absent: { label: "Absent", tone: "danger" },
};

export const reportMethodMeta: Record<LineFeedMethod, { label: string; tone: Tone }> = {
  face: { label: "Face Verify", tone: "info" },
  rfid: { label: "RFID Smartcard", tone: "primary" },
  fingerprint: { label: "Fingerprint", tone: "warning" },
  none: { label: "No Scan", tone: "neutral" },
};

export const recentLogMethodMeta: Record<NonNullable<RecentLogMethod>, { label: string; tone: Tone }> = {
  face: { label: "Face", tone: "info" },
  rfid: { label: "RFID", tone: "primary" },
  fingerprint: { label: "Fingerprint", tone: "warning" },
};
