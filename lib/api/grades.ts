import { request } from "./request";
import { ApiError } from "./errors";
import { apiGradeToOrgRow, gradeRowToApiPayload } from "./mappers";
import type { OrgRow } from "@/types/organization";

/**
 * List a tenant's grades. When the numeric tenant id is available it is
 * sent directly to GET /grades?tenant_id={id}; otherwise the BFF resolves
 * it from the tenant public id (ULID).
 */
export async function listGrades(tenantPublicId: string, tenantNumericId?: number | null): Promise<OrgRow[]> {
  const query =
    tenantNumericId !== null && tenantNumericId !== undefined
      ? "tenant_id=" + encodeURIComponent(String(tenantNumericId))
      : "tenant_public_id=" + encodeURIComponent(tenantPublicId);
  const body = await request<{ data?: unknown }>("/api/grades?" + query);
  const rows = Array.isArray(body?.data) ? body.data : [];
  return rows.map((row) => apiGradeToOrgRow(row));
}

/** Fetch a single grade by public_id. */
export async function getGrade(publicId: string): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/grades/" + encodeURIComponent(publicId));
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") {
    throw new ApiError("Grade not found.", 404);
  }
  return apiGradeToOrgRow(raw);
}

/** Create a grade. */
export async function createGrade(tenantPublicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/grades", {
    method: "POST",
    body: JSON.stringify({ ...gradeRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiGradeToOrgRow(body?.data);
}

/** Update a grade by public_id; returns the server row. */
export async function updateGrade(tenantPublicId: string, publicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/grades/" + encodeURIComponent(publicId), {
    method: "PUT",
    body: JSON.stringify({ ...gradeRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiGradeToOrgRow(body?.data);
}

/** Delete a grade by public_id. */
export async function deleteGrade(publicId: string): Promise<void> {
  await request("/api/grades/" + encodeURIComponent(publicId), { method: "DELETE" });
}
