import { request } from "./request";
import { ApiError } from "./errors";
import { apiBuildingToOrgRow, buildingRowToApiPayload } from "./mappers";
import type { OrgRow } from "@/types/organization";

/**
 * List a tenant's buildings. When the numeric tenant id is available it is
 * sent directly to GET /buildings?tenant_id={id}; otherwise the BFF resolves
 * it from the tenant public id (ULID).
 */
export async function listBuildings(tenantPublicId: string, tenantNumericId?: number | null): Promise<OrgRow[]> {
  const query =
    tenantNumericId !== null && tenantNumericId !== undefined
      ? "tenant_id=" + encodeURIComponent(String(tenantNumericId))
      : "tenant_public_id=" + encodeURIComponent(tenantPublicId);
  const body = await request<{ data?: unknown }>("/api/buildings?" + query);
  const rows = Array.isArray(body?.data) ? body.data : [];
  return rows.map((row) => apiBuildingToOrgRow(row));
}

/** Fetch a single building by public_id. */
export async function getBuilding(publicId: string): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/buildings/" + encodeURIComponent(publicId));
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") {
    throw new ApiError("Building not found.", 404);
  }
  return apiBuildingToOrgRow(raw);
}

/** Create a building; returns the server row (with id/public_id/created_at). */
export async function createBuilding(tenantPublicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/buildings", {
    method: "POST",
    body: JSON.stringify({ ...buildingRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiBuildingToOrgRow(body?.data);
}

/** Update a building by public_id; returns the server row. */
export async function updateBuilding(tenantPublicId: string, publicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/buildings/" + encodeURIComponent(publicId), {
    method: "PUT",
    body: JSON.stringify({ ...buildingRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiBuildingToOrgRow(body?.data);
}

/** Delete a building by public_id. */
export async function deleteBuilding(publicId: string): Promise<void> {
  await request("/api/buildings/" + encodeURIComponent(publicId), { method: "DELETE" });
}
