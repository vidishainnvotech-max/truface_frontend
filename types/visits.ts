/**
 * Visitor Management — backend visit lifecycle:
 * create (draft) → submit (pending_approval) → approval-actions (approved)
 * → screening → check-in (credential issued) → check-out (credential revoked).
 * Status strings are kept open (`string`) because the backend owns the enum
 * (draft / pending_approval / approved / checked_out seen so far).
 */
export interface VisitApprovalStep {
  id: string;
  stepNo: number;
  approverType: string;
  approverUserId: number | null;
  stepStatus: string;
  dueAt: string | null;
  actedAt: string | null;
  decisionCode: string | null;
  comment: string | null;
  recordVersion: number;
}

export interface Visit {
  /** Visit public id (ULID). */
  id: string;
  numericId: number | null;
  tenantId: number | null;
  visitType: string;
  visitStatus: string;
  purposeCode: string;
  purposeDescription: string;
  plannedStart: string;
  plannedEnd: string;
  escortRequired: boolean;
  visitorFullName: string;
  visitorMobile: string;
  visitorEmail: string;
  hostEmployeePublicId: string;
  hostEmployeeName?: string;
  locationPublicId: string;
  locationName?: string;
  guestsCount: number;
  approvalSteps: VisitApprovalStep[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Mirrors PDF #390 create body: `visitor{full_name}` (mobile/email exist only
 * on `guests[]`, not on the primary visitor), host/location public ids,
 * visit_type, purpose_code/description, planned window, escort_required,
 * plus optional company_public_id / retention_until.
 */
export interface VisitFormValues {
  fullName: string;
  hostEmployeePublicId: string;
  locationPublicId: string;
  companyPublicId?: string;
  visitType: string;
  purposeCode: string;
  purposeDescription: string;
  /** datetime-local strings ("2026-12-24T10:00"). */
  plannedStart: string;
  plannedEnd: string;
  escortRequired: boolean;
  retentionUntil?: string;
}

export interface ScreeningFormValues {
  checkType: string;
  providerCode: string;
  resultCode: string;
  riskLevel: string;
  evidenceReference: string;
}

export interface VisitCheckInFormValues {
  credentialType: string;
  badgePrinted: boolean;
  orientationCompleted: boolean;
  accessGroupId: string;
  checkinDeviceId?: string;
}

/** PDF #396: `{ badge_returned, reason }`. */
export interface VisitCheckOutFormValues {
  badgeReturned: boolean;
  reason: string;
}

/** One-time response of POST /visits/{id}/check-in. */
export interface VisitCheckInResult {
  visitPublicId: string;
  checkinSessionPublicId: string;
  credentialPublicId: string;
  /** Shown once — the backend does not return it again. */
  credentialSecret: string;
  accessGrantId: number | null;
  accessGrantStatus: string;
}

/** Response of POST /visits/{id}/check-out. */
export interface VisitCheckOutResult {
  visitPublicId: string;
  visitStatus: string;
  credentialStatus: string;
  accessGrantStatus: string;
}
