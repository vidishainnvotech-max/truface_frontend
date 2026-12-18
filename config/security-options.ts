import type { SelectOption } from "@/types/ui";
import type { Tone } from "@/types/common";
import type {
  FlagStatus,
  IncidentStatus,
  Plant,
  Severity,
  VerificationMethod,
} from "@/types/security";

/* ---------- Verification Issues filters ---------- */

export type DateRangeFilter = "24h" | "7d" | "30d";

export const verificationDateRangeOptions: SelectOption<DateRangeFilter>[] = [
  { label: "Today (Last 24h)", value: "24h" },
  { label: "Last 7 Days", value: "7d" },
  { label: "Last 30 Days", value: "30d" },
];

export type MethodFilter = "all" | VerificationMethod;

export const verificationMethodOptions: SelectOption<MethodFilter>[] = [
  { label: "All Methods (Face/RFID/Fingerprint)", value: "all" },
  { label: "Face Verify", value: "face" },
  { label: "GPS Geofence", value: "gps" },
  { label: "Fingerprint", value: "fingerprint" },
  { label: "RFID Smartcard", value: "rfid" },
];

export type PlantFilter = "all" | Plant;

export const verificationLocationOptions: SelectOption<PlantFilter>[] = [
  { label: "All Connected Plants", value: "all" },
  { label: "Pune Plant", value: "pune" },
  { label: "Mumbai HQ", value: "mumbai" },
  { label: "Chennai Factory", value: "chennai" },
  { label: "Noida R&D", value: "noida" },
  { label: "Ahmedabad Assembly", value: "ahmedabad" },
];

export type FlagStatusFilter = "open" | "all" | FlagStatus;

export const flagStatusOptions: SelectOption<FlagStatusFilter>[] = [
  { label: "Pending & Investigating", value: "open" },
  { label: "All Statuses", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Investigating", value: "investigating" },
  { label: "Resolved", value: "resolved" },
];

/* ---------- Suspicious Activity filters ---------- */

export type SeverityFilter = "crit-high" | "all" | Severity;

export const severityFilterOptions: SelectOption<SeverityFilter>[] = [
  { label: "Critical & High Warnings", value: "crit-high" },
  { label: "All Severities", value: "all" },
  { label: "Critical", value: "critical" },
  { label: "High", value: "high" },
  { label: "Medium", value: "medium" },
  { label: "Low", value: "low" },
];

export type DeviceFeedFilter = "all" | "gates" | "indoor" | "field";

export const deviceFeedOptions: SelectOption<DeviceFeedFilter>[] = [
  { label: "All Connected Smart Terminals", value: "all" },
  { label: "Gate Terminals", value: "gates" },
  { label: "Indoor Readers", value: "indoor" },
  { label: "Field Mobile Units", value: "field" },
];

export type TimeframeFilter = "24h" | "7d" | "30d";

export const timeframeOptions: SelectOption<TimeframeFilter>[] = [
  { label: "Today (Last 24h)", value: "24h" },
  { label: "Last 7 Days", value: "7d" },
  { label: "Last 30 Days", value: "30d" },
];

/* ---------- Label / tone meta ---------- */

export const methodMeta: Record<VerificationMethod, { label: string; tone: Tone }> = {
  face: { label: "Face Verify", tone: "info" },
  gps: { label: "GPS Geofence", tone: "warning" },
  fingerprint: { label: "Fingerprint", tone: "primary" },
  rfid: { label: "RFID Smartcard", tone: "neutral" },
};

export const flagStatusMeta: Record<FlagStatus, { label: string; tone: Tone }> = {
  pending: { label: "Pending", tone: "warning" },
  investigating: { label: "Investigating", tone: "info" },
  resolved: { label: "Resolved", tone: "success" },
};

export const severityMeta: Record<Severity, { label: string; tone: Tone }> = {
  critical: { label: "Critical", tone: "danger" },
  high: { label: "High", tone: "danger" },
  medium: { label: "Medium", tone: "warning" },
  low: { label: "Low", tone: "info" },
};

export const incidentStatusMeta: Record<IncidentStatus, { label: string; tone: Tone }> = {
  investigating: { label: "Investigating", tone: "info" },
  pending: { label: "Pending", tone: "warning" },
  "under-review": { label: "Under Review", tone: "info" },
  resolved: { label: "Resolved", tone: "success" },
};
