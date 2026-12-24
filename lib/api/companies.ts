import { request } from "./request";
import { apiCompanyToOrgRow, companyRowToApiPayload } from "./mappers";
import type { OrgRow } from "@/types/organization";

/**
 * List a tenant's companies. When the numeric tenant id is available it is
 * sent directly to GET /companies?tenant_id={id}; otherwise the BFF resolves
 * it from the tenant public id (ULID).
 */
export async function listCompanies(tenantPublicId: string, tenantNumericId?: number | null): Promise<OrgRow[]> {
  const query =
    tenantNumericId !== null && tenantNumericId !== undefined
      ? "tenant_id=" + encodeURIComponent(String(tenantNumericId))
      : "tenant_public_id=" + encodeURIComponent(tenantPublicId);
  const body = await request<{ data?: unknown }>("/api/companies?" + query);
  const rows = Array.isArray(body?.data) ? body.data : [];
  return rows.map((row) => apiCompanyToOrgRow(row));
}

/** Create a company; returns the server row (with id/public_id/created_at). */
export async function createCompany(tenantPublicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/companies", {
    method: "POST",
    body: JSON.stringify({ ...companyRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiCompanyToOrgRow(body?.data);
}

/** Update a company by public_id; returns the server row. */
export async function updateCompany(tenantPublicId: string, publicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/companies/" + encodeURIComponent(publicId), {
    method: "PUT",
    body: JSON.stringify({ ...companyRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiCompanyToOrgRow(body?.data);
}

/** Delete a company by public_id. */
export async function deleteCompany(publicId: string): Promise<void> {
  await request("/api/companies/" + encodeURIComponent(publicId), { method: "DELETE" });
}
