import { ApiError } from "./errors";
import { request } from "./request";
import {
  apiVisitCheckInResult,
  apiVisitCheckOutResult,
  apiVisitToVisit,
  screeningFormToApiPayload,
  visitCheckInToApiPayload,
  visitCheckOutToApiPayload,
  visitFormToApiPayload,
} from "./mappers";
import type {
  ScreeningFormValues,
  Visit,
  VisitCheckInFormValues,
  VisitCheckInResult,
  VisitCheckOutFormValues,
  VisitCheckOutResult,
  VisitFormValues,
} from "@/types/visits";

/**
 * Visitor Management client (BFF-backed):
 *   GET  /api/visits?tenant_id={n}                  — list visits
 *   POST /api/visits                                — preregister (draft)
 *   GET  /api/visits/{publicId}?tenant_id={n}       — detail
 *   POST /api/visits/{publicId}/submit              — submit for approval
 *   POST /api/visits/{publicId}/approval-actions    — approve / reject
 *   POST /api/visits/{publicId}/screening           — record screening
 *   POST /api/visits/{publicId}/check-in            — issue credential
 *   POST /api/visits/{publicId}/check-out           — revoke credential
 */
export async function listVisits(tenantNumericId?: number | null): Promise<{ visits: Visit[]; total: number }> {
  const qs = tenantNumericId !== null && tenantNumericId !== undefined ? `?tenant_id=${tenantNumericId}` : "";
  const body = await request<{ data?: unknown; total?: number }>("/api/visits" + qs);
  const rows = Array.isArray(body?.data) ? body.data : [];
  return {
    visits: rows.map((row) => apiVisitToVisit(row)),
    total: typeof body?.total === "number" ? body.total : rows.length,
  };
}

export async function getVisit(
  publicId: string,
  tenantNumericId?: number | null
): Promise<Visit> {
  const qs = tenantNumericId !== null && tenantNumericId !== undefined ? `?tenant_id=${tenantNumericId}` : "";
  const body = await request<{ data?: unknown }>("/api/visits/" + encodeURIComponent(publicId) + qs);
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") {
    throw new ApiError("Visit not found.", 404);
  }
  return apiVisitToVisit(raw);
}

/** Preregister a visit (status: draft). */
export async function createVisit(
  values: VisitFormValues,
  tenantNumericId?: number | null
): Promise<Visit> {
  const payload = visitFormToApiPayload(values);
  if (tenantNumericId !== null && tenantNumericId !== undefined) payload.tenant_id = tenantNumericId;
  const body = await request<{ data?: unknown }>("/api/visits", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return apiVisitToVisit(body?.data);
}

/** Submit a draft visit for approval. */
export async function submitVisit(
  publicId: string,
  additionalApproverUserIds: number[] = []
): Promise<Visit> {
  const body = await request<{ data?: unknown }>("/api/visits/" + encodeURIComponent(publicId) + "/submit", {
    method: "POST",
    body: JSON.stringify({ additional_approver_user_ids: additionalApproverUserIds }),
  });
  return apiVisitToVisit(body?.data);
}

/** Record an approval decision ("approve" | "reject") with an optional comment. */
export async function recordVisitApproval(
  publicId: string,
  decision: string,
  comment?: string
): Promise<Visit> {
  const body = await request<{ data?: unknown }>(
    "/api/visits/" + encodeURIComponent(publicId) + "/approval-actions",
    {
      method: "POST",
      body: JSON.stringify({ decision, comment: comment?.trim() ? comment.trim() : null }),
    }
  );
  return apiVisitToVisit(body?.data);
}

/** Record a screening result for a visit. */
export async function recordVisitScreening(
  publicId: string,
  values: ScreeningFormValues
): Promise<void> {
  await request("/api/visits/" + encodeURIComponent(publicId) + "/screening", {
    method: "POST",
    body: JSON.stringify(screeningFormToApiPayload(values)),
  });
}

/** Check a visitor in — issues the temporary credential (secret shown once). */
export async function checkInVisit(
  publicId: string,
  values: VisitCheckInFormValues
): Promise<VisitCheckInResult> {
  const body = await request<{ data?: unknown }>(
    "/api/visits/" + encodeURIComponent(publicId) + "/check-in",
    {
      method: "POST",
      body: JSON.stringify(visitCheckInToApiPayload(values)),
    }
  );
  return apiVisitCheckInResult(body?.data);
}

/** Check a visitor out — revokes the credential. */
export async function checkOutVisit(
  publicId: string,
  values: VisitCheckOutFormValues
): Promise<VisitCheckOutResult> {
  const body = await request<{ data?: unknown }>(
    "/api/visits/" + encodeURIComponent(publicId) + "/check-out",
    {
      method: "POST",
      body: JSON.stringify(visitCheckOutToApiPayload(values)),
    }
  );
  return apiVisitCheckOutResult(body?.data);
}
