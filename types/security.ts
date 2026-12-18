import type { Tone } from "@/types/common";

export type VerificationMethod = "face" | "gps" | "fingerprint" | "rfid";
export type FlagStatus = "pending" | "investigating" | "resolved";
export type Plant = "pune" | "mumbai" | "chennai" | "noida" | "ahmedabad";

export interface VerificationFlag {
  id: string;
  time: string;
  date: string;
  employeeName: string;
  employeeId: string;
  plant: Plant;
  location: string;
  method: VerificationMethod;
  failureReason: string;
  attempts: number;
  status: FlagStatus;
}

export type Severity = "critical" | "high" | "medium" | "low";
export type IncidentStatus = "investigating" | "pending" | "under-review" | "resolved";

export interface SuspiciousIncident {
  id: string;
  time: string;
  employeeName: string;
  employeeId: string;
  incidentType: string;
  description: string;
  location: string;
  severity: Severity;
  status: IncidentStatus;
}

export interface SecurityStat {
  label: string;
  badge: string;
  badgeTone: Tone;
  value: number;
}
