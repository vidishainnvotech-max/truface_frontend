import { request } from "./request";
import { ApiError } from "./errors";
import { apiDesignationToOrgRow, designationRowToApiPayload } from "./mappers";
import type { OrgRow } from "@/types/organization";

/**
 * List a tenant's designations. When the numeric tenant id is available it is
 * sent directly to GET /designations?tenant_id={id}; otherwise the BFF
 * resolves it from the tenant public id (ULID).
 */
export async function listDesignations(
  tenantPublicId: string,
  tenantNumericId?: number | null
): Promise<OrgRow[]> {
  const query =
    tenantNumericId !== null && tenantNumericId !== undefined
      ? "tenant_id=" + encodeURIComponent(String(tenantNumericId))
      : "tenant_public_id=" + encodeURIComponent(tenantPublicId);
  const body = await request<{ data?: unknown }>("/api/designations?" + query);
  const rows = Array.isArray(body?.data) ? body.data : [];
  return rows.map((row) => apiDesignationToOrgRow(row));
}

/** Fetch a single designation by public_id. */
export async function getDesignation(publicId: string): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/designations/" + encodeURIComponent(publicId));
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") {
    throw new ApiError("Designation not found.", 404);
  }
  return apiDesignationToOrgRow(raw);
}

/** Create a designation. */
export async function createDesignation(tenantPublicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/designations", {
    method: "POST",
    body: JSON.stringify({ ...designationRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiDesignationToOrgRow(body?.data);
}

/** Update a designation by public_id; returns the server row. */
export async function updateDesignation(
  tenantPublicId: string,
  publicId: string,
  row: OrgRow,
  tenantNumericId?: number | null
): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/designations/" + encodeURIComponent(publicId), {
    method: "PUT",
    body: JSON.stringify({ ...designationRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiDesignationToOrgRow(body?.data);
}

/** Delete a designation by public_id. */
export async function deleteDesignation(publicId: string): Promise<void> {
  await request("/api/designations/" + encodeURIComponent(publicId), { method: "DELETE" });
}
