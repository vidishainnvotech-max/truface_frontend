import { request } from "./request";
import { ApiError } from "./errors";
import { apiBranchToOrgRow, branchRowToApiPayload } from "./mappers";
import type { OrgRow } from "@/types/organization";

/**
 * List a tenant's branches. When the numeric tenant id is available it is
 * sent directly to GET /branches?tenant_id={id}; otherwise the BFF resolves
 * it from the tenant public id (ULID).
 */
export async function listBranches(tenantPublicId: string, tenantNumericId?: number | null): Promise<OrgRow[]> {
  const query =
    tenantNumericId !== null && tenantNumericId !== undefined
      ? "tenant_id=" + encodeURIComponent(String(tenantNumericId))
      : "tenant_public_id=" + encodeURIComponent(tenantPublicId);
  const body = await request<{ data?: unknown }>("/api/branches?" + query);
  const rows = Array.isArray(body?.data) ? body.data : [];
  return rows.map((row) => apiBranchToOrgRow(row));
}

/** Fetch a single branch by public_id. */
export async function getBranch(publicId: string): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/branches/" + encodeURIComponent(publicId));
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") {
    throw new ApiError("Branch not found.", 404);
  }
  return apiBranchToOrgRow(raw);
}

/** Create a branch; returns the server row (with id/public_id/created_at). */
export async function createBranch(tenantPublicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/branches", {
    method: "POST",
    body: JSON.stringify({ ...branchRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiBranchToOrgRow(body?.data);
}

/** Update a branch by public_id; returns the server row. */
export async function updateBranch(tenantPublicId: string, publicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/branches/" + encodeURIComponent(publicId), {
    method: "PUT",
    body: JSON.stringify({ ...branchRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiBranchToOrgRow(body?.data);
}

/** Delete a branch by public_id. */
export async function deleteBranch(publicId: string): Promise<void> {
  await request("/api/branches/" + encodeURIComponent(publicId), { method: "DELETE" });
}
