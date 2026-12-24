import { request } from "./request";
import { ApiError } from "./errors";
import { apiZoneToOrgRow, zoneRowToApiPayload } from "./mappers";
import type { OrgRow } from "@/types/organization";

/**
 * List a tenant's zones. When the numeric tenant id is available it is
 * sent directly to GET /zones?tenant_id={id}; otherwise the BFF resolves
 * it from the tenant public id (ULID).
 */
export async function listZones(tenantPublicId: string, tenantNumericId?: number | null): Promise<OrgRow[]> {
  const query =
    tenantNumericId !== null && tenantNumericId !== undefined
      ? "tenant_id=" + encodeURIComponent(String(tenantNumericId))
      : "tenant_public_id=" + encodeURIComponent(tenantPublicId);
  const body = await request<{ data?: unknown }>("/api/zones?" + query);
  const rows = Array.isArray(body?.data) ? body.data : [];
  return rows.map((row) => apiZoneToOrgRow(row));
}

/** Fetch a single zone by public_id. */
export async function getZone(publicId: string): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/zones/" + encodeURIComponent(publicId));
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") {
    throw new ApiError("Zone not found.", 404);
  }
  return apiZoneToOrgRow(raw);
}

/** Create a zone; returns the server row (with id/public_id/created_at). */
export async function createZone(tenantPublicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/zones", {
    method: "POST",
    body: JSON.stringify({ ...zoneRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiZoneToOrgRow(body?.data);
}

/** Update a zone by public_id; returns the server row. */
export async function updateZone(tenantPublicId: string, publicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/zones/" + encodeURIComponent(publicId), {
    method: "PUT",
    body: JSON.stringify({ ...zoneRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiZoneToOrgRow(body?.data);
}

/** Delete a zone by public_id. */
export async function deleteZone(publicId: string): Promise<void> {
  await request("/api/zones/" + encodeURIComponent(publicId), { method: "DELETE" });
}
