export type EmployeeType = "factory" | "field";
export type VerificationMethod = "face" | "fingerprint" | "rfid";
export type SecurityLevel = "two-factor" | "face" | "face-pin";
export type EmployeeStatus = "active" | "inactive" | "on_leave";

export interface Employee {
  /** Employee public id (ULID) — used in API paths and route params. */
  id: string;
  username: string;
  employeeCode: string;
  tenantId: number | null;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  joiningDate: string;
  location: string;
  employeeType: EmployeeType;
  shiftPattern: string;
  biometrics: { face: boolean; fingerprint: boolean; rfid: boolean };
  securityLevel: SecurityLevel;
  method: VerificationMethod;
  status: EmployeeStatus;
  attendanceEnabled: boolean;
  accessControlEnabled: boolean;
  mobileAttendanceEnabled: boolean;
  lastAttendance: string;
  /** Assigned employee category public id, when the backend provides one. */
  categoryId?: string | null;
  categoryName?: string;
  /** Assigned employee group public id, when the backend provides one. */
  groupId?: string | null;
  groupName?: string;
  /** PDF #209/#207 fields, when the backend provides them. */
  companyId?: number | null;
  payrollCode?: string;
  legacyBiometricCode?: string;
  sourceSystem?: string;
  sourceReference?: string;
  confirmationDate?: string;
  probationEndDate?: string;
  resignationSubmittedDate?: string;
  lastWorkingDate?: string;
  separationReasonCode?: string;
}

/**
 * Fields mirror the PDF employee contract (#207 create / #210 update):
 * `name, email, password, password_confirmation, company_id` plus
 * payroll/source/lifecycle fields and the three enablement flags.
 * Department/designation/location/category/group live on
 * `/employee-assignments` (#187), phone on `/employees/{id}/contacts` (#218) —
 * they are intentionally NOT part of this form/payload.
 */
export interface EmployeeFormValues {
  fullName: string;
  email: string;
  /** Create only — numeric company id. Never sent on update. */
  companyId?: string;
  payrollCode?: string;
  legacyBiometricCode?: string;
  sourceSystem?: string;
  sourceReference?: string;
  joiningDate: string;
  confirmationDate?: string;
  probationEndDate?: string;
  resignationSubmittedDate?: string;
  lastWorkingDate?: string;
  separationReasonCode?: string;
  status: EmployeeStatus;
  attendanceEnabled: boolean;
  accessControlEnabled: boolean;
  mobileAttendanceEnabled: boolean;
  /** Create only — never sent on update. */
  password: string;
  passwordConfirmation: string;
}

export type AttendanceStatus = "on-time" | "late" | "absent" | "early-departure";

export interface AttendanceLogEntry {
  date: string;
  checkIn: string;
  checkOut: string;
  duration: string;
  method: VerificationMethod;
  gate: string;
  status: AttendanceStatus;
}

export interface AssignedLocation {
  name: string;
  type: "Primary" | "Secondary";
  radius: string;
}

export interface CheckInLocation {
  name: string;
  time: string;
  inGeofence: boolean;
}

export interface SystemEvent {
  timestamp: string;
  type: string;
  description: string;
  device: string;
  status: "success" | "failed" | "pending";
}

export interface EmployeeDetails {
  todayVerification: {
    verified: boolean;
    checkIn: string;
    terminal: string;
    method: VerificationMethod;
  };
  recentLogs: AttendanceLogEntry[];
  monthStats: {
    daysPresent: number;
    presentPct: string;
    avgCheckIn: string;
    lateArrivals: number;
    overtimeHours: string;
  };
  attendancePattern: { name: string; value: number }[];
  punctuality: {
    score: number;
    onTime: number;
    late: number;
    halfDay: number;
    absent: number;
  };
  biometrics: {
    face: { enrolled: boolean; enrolledOn: string; accuracy: string; lastScan: string };
    rfid: { assigned: boolean; cardId: string; assignedOn: string; expiry: string; slots: string };
    fingerprints: { count: number; profiles: { label: string; verified: boolean }[] };
  };
  securityScore: number;
  monthSummary: {
    totalScheduled: number;
    presentRate: string;
    absentDays: number;
    lateIncidents: number;
    avgWorkHours: string;
  };
  monthLogs: AttendanceLogEntry[];
  assignedLocations: AssignedLocation[];
  recentCheckIns: CheckInLocation[];
  geofenceAdherence: string;
  violations: number;
  system: {
    lastLogin: string;
    lastLoginSource: string;
    failedAttempts: number;
    profileUpdates: number;
    profileUpdateNote: string;
    accessRequests: number;
  };
  events: SystemEvent[];
}

/* -------------------------------------------------------------------------- */
/* Employee Categories — /employee-categories                                  */
/* -------------------------------------------------------------------------- */

export type AccessRiskLevel = "standard" | "elevated" | "restricted";

export interface EmployeeCategory {
  /** Category public id (ULID). */
  id: string;
  tenantId: number | null;
  code: string;
  name: string;
  categoryClass: string;
  description: string;
  attendanceRequired: boolean;
  shiftEligible: boolean;
  overtimeEligible: boolean;
  accessRiskLevel: AccessRiskLevel;
  status: "active" | "inactive";
}

export interface EmployeeCategoryFormValues {
  /** Create only (PDF #195) — not sent on update (#197). */
  code: string;
  name: string;
  categoryClass: string;
  companyId?: string;
  statutoryClassification?: string;
  description: string;
  attendanceRequired: boolean;
  shiftEligible: boolean;
  overtimeEligible: boolean;
  accessRiskLevel: AccessRiskLevel;
  colorHex?: string;
  sortOrder?: string;
  status: "active" | "inactive";
  effectiveFrom?: string;
  effectiveTo?: string;
}

/* -------------------------------------------------------------------------- */
/* Employee Groups — /employee-groups                                          */
/* -------------------------------------------------------------------------- */

export type EmployeeGroupType = "general" | "department" | "project" | "shift" | "custom";

export interface EmployeeGroup {
  /** Group public id (ULID). */
  id: string;
  tenantId: number | null;
  companyId: number | null;
  parentGroupId: number | null;
  code: string;
  name: string;
  groupType: EmployeeGroupType;
  description: string;
  externalCode: string;
  sortOrder: number;
  status: "active" | "inactive";
  effectiveFrom: string;
  effectiveTo: string;
  settings: Record<string, unknown>;
}

export interface EmployeeGroupFormValues {
  /** Create only (PDF #201) — not sent on update (#203). */
  code: string;
  name: string;
  groupType: EmployeeGroupType;
  companyId?: string;
  parentGroupId?: string;
  description: string;
  externalCode: string;
  sortOrder: string;
  status: "active" | "inactive";
  effectiveFrom: string;
  effectiveTo: string;
  settings: string;
}
