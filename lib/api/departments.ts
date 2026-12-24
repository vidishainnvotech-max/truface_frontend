import { request } from "./request";
import { ApiError } from "./errors";
import { apiDepartmentToOrgRow, departmentRowToApiPayload } from "./mappers";
import type { OrgRow } from "@/types/organization";

/**
 * List a tenant's departments. When the numeric tenant id is available it is
 * sent directly to GET /departments?tenant_id={id}; otherwise the BFF resolves
 * it from the tenant public id (ULID).
 */
export async function listDepartments(tenantPublicId: string, tenantNumericId?: number | null): Promise<OrgRow[]> {
  const query =
    tenantNumericId !== null && tenantNumericId !== undefined
      ? "tenant_id=" + encodeURIComponent(String(tenantNumericId))
      : "tenant_public_id=" + encodeURIComponent(tenantPublicId);
  const body = await request<{ data?: unknown }>("/api/departments?" + query);
  const rows = Array.isArray(body?.data) ? body.data : [];
  return rows.map((row) => apiDepartmentToOrgRow(row));
}

/** Fetch a single department by public_id. */
export async function getDepartment(publicId: string): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/departments/" + encodeURIComponent(publicId));
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") {
    throw new ApiError("Department not found.", 404);
  }
  return apiDepartmentToOrgRow(raw);
}

/** Create a department (or a child department when parent_department_id is set). */
export async function createDepartment(tenantPublicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/departments", {
    method: "POST",
    body: JSON.stringify({ ...departmentRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiDepartmentToOrgRow(body?.data);
}

/** Update a department by public_id; returns the server row. */
export async function updateDepartment(tenantPublicId: string, publicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/departments/" + encodeURIComponent(publicId), {
    method: "PUT",
    body: JSON.stringify({ ...departmentRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiDepartmentToOrgRow(body?.data);
}

/** Delete a department by public_id. */
export async function deleteDepartment(publicId: string): Promise<void> {
  await request("/api/departments/" + encodeURIComponent(publicId), { method: "DELETE" });
}
