import { request } from "./request";
import { apiLegalEntityToOrgRow, legalEntityRowToApiPayload } from "./mappers";
import type { OrgRow } from "@/types/organization";

/**
 * List a tenant's legal entities. When the numeric tenant id is available it is
 * sent directly to GET /legal-entities?tenant_id={id}; otherwise the BFF
 * resolves it from the tenant public id (ULID).
 */
export async function listLegalEntities(tenantPublicId: string, tenantNumericId?: number | null): Promise<OrgRow[]> {
  const query =
    tenantNumericId !== null && tenantNumericId !== undefined
      ? "tenant_id=" + encodeURIComponent(String(tenantNumericId))
      : "tenant_public_id=" + encodeURIComponent(tenantPublicId);
  const body = await request<{ data?: unknown }>("/api/legal-entities?" + query);
  const rows = Array.isArray(body?.data) ? body.data : [];
  return rows.map((row) => apiLegalEntityToOrgRow(row));
}

/** Create a legal entity; returns the server row. */
export async function createLegalEntity(tenantPublicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/legal-entities", {
    method: "POST",
    body: JSON.stringify({ ...legalEntityRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiLegalEntityToOrgRow(body?.data);
}

/** Update a legal entity by public_id; returns the server row. */
export async function updateLegalEntity(tenantPublicId: string, publicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/legal-entities/" + encodeURIComponent(publicId), {
    method: "PUT",
    body: JSON.stringify({ ...legalEntityRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiLegalEntityToOrgRow(body?.data);
}

/** Delete a legal entity by public_id. */
export async function deleteLegalEntity(publicId: string): Promise<void> {
  await request("/api/legal-entities/" + encodeURIComponent(publicId), { method: "DELETE" });
}
