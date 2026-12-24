import { request } from "./request";
import { ApiError } from "./errors";
import { apiDoorToOrgRow, doorRowToApiPayload } from "./mappers";
import type { OrgRow } from "@/types/organization";

/**
 * List a tenant's doors. When the numeric tenant id is available it is
 * sent directly to GET /doors?tenant_id={id}; otherwise the BFF resolves
 * it from the tenant public id (ULID).
 */
export async function listDoors(tenantPublicId: string, tenantNumericId?: number | null): Promise<OrgRow[]> {
  const query =
    tenantNumericId !== null && tenantNumericId !== undefined
      ? "tenant_id=" + encodeURIComponent(String(tenantNumericId))
      : "tenant_public_id=" + encodeURIComponent(tenantPublicId);
  const body = await request<{ data?: unknown }>("/api/doors?" + query);
  const rows = Array.isArray(body?.data) ? body.data : [];
  return rows.map((row) => apiDoorToOrgRow(row));
}

/** Fetch a single door by public_id. */
export async function getDoor(publicId: string): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/doors/" + encodeURIComponent(publicId));
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") {
    throw new ApiError("Door not found.", 404);
  }
  return apiDoorToOrgRow(raw);
}

/** Create a door; returns the server row (with id/public_id/created_at). */
export async function createDoor(tenantPublicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/doors", {
    method: "POST",
    body: JSON.stringify({ ...doorRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiDoorToOrgRow(body?.data);
}

/** Update a door by public_id; returns the server row. */
export async function updateDoor(tenantPublicId: string, publicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/doors/" + encodeURIComponent(publicId), {
    method: "PUT",
    body: JSON.stringify({ ...doorRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiDoorToOrgRow(body?.data);
}

/** Delete a door by public_id. */
export async function deleteDoor(publicId: string): Promise<void> {
  await request("/api/doors/" + encodeURIComponent(publicId), { method: "DELETE" });
}
