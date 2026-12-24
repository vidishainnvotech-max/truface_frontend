import { request } from "./request";
import { ApiError } from "./errors";
import { apiFloorToOrgRow, floorRowToApiPayload } from "./mappers";
import type { OrgRow } from "@/types/organization";

/**
 * List a tenant's floors. When the numeric tenant id is available it is
 * sent directly to GET /floors?tenant_id={id}; otherwise the BFF resolves
 * it from the tenant public id (ULID).
 */
export async function listFloors(tenantPublicId: string, tenantNumericId?: number | null): Promise<OrgRow[]> {
  const query =
    tenantNumericId !== null && tenantNumericId !== undefined
      ? "tenant_id=" + encodeURIComponent(String(tenantNumericId))
      : "tenant_public_id=" + encodeURIComponent(tenantPublicId);
  const body = await request<{ data?: unknown }>("/api/floors?" + query);
  const rows = Array.isArray(body?.data) ? body.data : [];
  return rows.map((row) => apiFloorToOrgRow(row));
}

/** Fetch a single floor by public_id. */
export async function getFloor(publicId: string): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/floors/" + encodeURIComponent(publicId));
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") {
    throw new ApiError("Floor not found.", 404);
  }
  return apiFloorToOrgRow(raw);
}

/** Create a floor; returns the server row (with id/public_id/created_at). */
export async function createFloor(tenantPublicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/floors", {
    method: "POST",
    body: JSON.stringify({ ...floorRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiFloorToOrgRow(body?.data);
}

/** Update a floor by public_id; returns the server row. */
export async function updateFloor(tenantPublicId: string, publicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/floors/" + encodeURIComponent(publicId), {
    method: "PUT",
    body: JSON.stringify({ ...floorRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiFloorToOrgRow(body?.data);
}

/** Delete a floor by public_id. */
export async function deleteFloor(publicId: string): Promise<void> {
  await request("/api/floors/" + encodeURIComponent(publicId), { method: "DELETE" });
}
