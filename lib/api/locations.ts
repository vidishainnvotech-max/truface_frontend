import { request } from "./request";
import { ApiError } from "./errors";
import { apiLocationToOrgRow, locationRowToApiPayload } from "./mappers";
import type { OrgRow } from "@/types/organization";

/**
 * List a tenant's locations. When the numeric tenant id is available it is
 * sent directly to GET /locations?tenant_id={id}; otherwise the BFF resolves
 * it from the tenant public id (ULID).
 */
export async function listLocations(tenantPublicId: string, tenantNumericId?: number | null): Promise<OrgRow[]> {
  const query =
    tenantNumericId !== null && tenantNumericId !== undefined
      ? "tenant_id=" + encodeURIComponent(String(tenantNumericId))
      : "tenant_public_id=" + encodeURIComponent(tenantPublicId);
  const body = await request<{ data?: unknown }>("/api/locations?" + query);
  const rows = Array.isArray(body?.data) ? body.data : [];
  return rows.map((row) => apiLocationToOrgRow(row));
}

/** Fetch a single location by public_id. */
export async function getLocation(publicId: string): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/locations/" + encodeURIComponent(publicId));
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") {
    throw new ApiError("Location not found.", 404);
  }
  return apiLocationToOrgRow(raw);
}

/** Create a location; returns the server row (with id/public_id/created_at). */
export async function createLocation(tenantPublicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/locations", {
    method: "POST",
    body: JSON.stringify({ ...locationRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiLocationToOrgRow(body?.data);
}

/** Update a location by public_id; returns the server row. */
export async function updateLocation(tenantPublicId: string, publicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/locations/" + encodeURIComponent(publicId), {
    method: "PUT",
    body: JSON.stringify({ ...locationRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiLocationToOrgRow(body?.data);
}

/** Delete a location by public_id. */
export async function deleteLocation(publicId: string): Promise<void> {
  await request("/api/locations/" + encodeURIComponent(publicId), { method: "DELETE" });
}
