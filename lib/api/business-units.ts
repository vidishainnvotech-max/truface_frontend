import { request } from "./request";
import { ApiError } from "./errors";
import { apiBusinessUnitToOrgRow, businessUnitRowToApiPayload } from "./mappers";
import type { OrgRow } from "@/types/organization";

/**
 * List a tenant's business units. When the numeric tenant id is available it
 * is sent directly to GET /business-units?tenant_id={id}; otherwise the BFF
 * resolves it from the tenant public id (ULID). An optional company id narrows
 * the list to a single company.
 */
export async function listBusinessUnits(
  tenantPublicId: string,
  tenantNumericId?: number | null,
  companyId?: number | null
): Promise<OrgRow[]> {
  const params = new URLSearchParams();
  if (tenantNumericId !== null && tenantNumericId !== undefined) {
    params.set("tenant_id", String(tenantNumericId));
  } else {
    params.set("tenant_public_id", tenantPublicId);
  }
  if (companyId !== null && companyId !== undefined) {
    params.set("company_id", String(companyId));
  }
  const body = await request<{ data?: unknown }>("/api/business-units?" + params.toString());
  const rows = Array.isArray(body?.data) ? body.data : [];
  return rows.map((row) => apiBusinessUnitToOrgRow(row));
}

/** Fetch a single business unit by public_id (scoped by tenant/company ids). */
export async function getBusinessUnit(
  publicId: string,
  tenantPublicId: string,
  tenantNumericId?: number | null,
  companyId?: number | null
): Promise<OrgRow> {
  const params = new URLSearchParams();
  if (tenantNumericId !== null && tenantNumericId !== undefined) {
    params.set("tenant_id", String(tenantNumericId));
  } else {
    params.set("tenant_public_id", tenantPublicId);
  }
  if (companyId !== null && companyId !== undefined) {
    params.set("company_id", String(companyId));
  }
  const qs = params.toString();
  const body = await request<{ data?: unknown }>(
    "/api/business-units/" + encodeURIComponent(publicId) + (qs ? `?${qs}` : "")
  );
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") {
    throw new ApiError("Business unit not found.", 404);
  }
  return apiBusinessUnitToOrgRow(raw);
}

/** Create a business unit (or a child unit when parent_business_unit_id is set). */
export async function createBusinessUnit(tenantPublicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/business-units", {
    method: "POST",
    body: JSON.stringify({ ...businessUnitRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiBusinessUnitToOrgRow(body?.data);
}

/** Update a business unit by public_id; returns the server row. */
export async function updateBusinessUnit(tenantPublicId: string, publicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await request<{ data?: unknown }>("/api/business-units/" + encodeURIComponent(publicId), {
    method: "PUT",
    body: JSON.stringify({ ...businessUnitRowToApiPayload(row), ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : { tenant_public_id: tenantPublicId }) }),
  });
  return apiBusinessUnitToOrgRow(body?.data);
}

/** Delete a business unit by public_id. */
export async function deleteBusinessUnit(publicId: string): Promise<void> {
  await request("/api/business-units/" + encodeURIComponent(publicId), { method: "DELETE" });
}
