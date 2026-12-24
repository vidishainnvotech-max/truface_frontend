import { request } from "./request";
import { ApiError } from "./errors";
import { apiGateToOrgRow, gateRowToApiPayload } from "./mappers";
import type { OrgRow } from "@/types/organization";

/**
 * List a tenant's gates. When the numeric tenant id is available it is
 * sent directly to GET /gates?tenant_id={id}; otherwise the BFF resolves
 * it from the tenant public id (ULID).
 */
export async function listGates(tenantPublicId: string, tenantNumericId?: number | null): Promise<OrgRow[]> {
  const query =
    tenantNumericId !== null && tenantNumericId !== undefined
      ? "tenant_id=" + encodeURIComponent(String(tenantNumericId))
      : "tenant_public_id=" + encodeURIComponent(tenantPublicId);
  const body = await request<{ data?: unknown }>("/api/gates?" + query);
  const rows = Array.isArray(body?.data) ? body.data : [];
  return rows.map((row) => apiGateToOrgRow(row));
}

/** Fetch a single gate by public_id. */
export async function getGate(publicId: string): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/gates/" + encodeURIComponent(publicId));
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") {
    throw new ApiError("Gate not found.", 404);
  }
  return apiGateToOrgRow(raw);
}

/** Create a gate; returns the server row (with id/public_id/created_at). */
export async function createGate(tenantPublicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/gates", {
    method: "POST",
    body: JSON.stringify({ ...gateRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiGateToOrgRow(body?.data);
}

/** Update a gate by public_id; returns the server row. */
export async function updateGate(tenantPublicId: string, publicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/gates/" + encodeURIComponent(publicId), {
    method: "PUT",
    body: JSON.stringify({ ...gateRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiGateToOrgRow(body?.data);
}

/** Delete a gate by public_id. */
export async function deleteGate(publicId: string): Promise<void> {
  await request("/api/gates/" + encodeURIComponent(publicId), { method: "DELETE" });
}
