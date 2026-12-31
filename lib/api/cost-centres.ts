import { ApiError } from "./errors";
import { adminFetch, adminGet, adminList, enc, pickData } from "./admin";
import { apiCostCentreToOrgRow, costCentreRowToApiPayload } from "./mappers";
import type { OrgRow } from "@/types/organization";

/** Cost centres client (PDF #136–141) via the /api/admin BFF proxy. */
export async function listCostCentres(_tenantPublicId: string, tenantNumericId?: number | null): Promise<OrgRow[]> {
  const { rows } = await adminList("/cost-centres", {
    ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : {}),
    per_page: 100,
    page: 1,
  });
  return rows.map((row) => apiCostCentreToOrgRow(row));
}

export async function getCostCentre(publicId: string): Promise<OrgRow> {
  const raw = await adminGet<unknown>(`/cost-centres/${enc(publicId)}`);
  if (!raw || typeof raw !== "object") throw new ApiError("Cost centre not found.", 404);
  return apiCostCentreToOrgRow(raw);
}

export async function createCostCentre(
  _tenantPublicId: string,
  row: OrgRow,
  tenantNumericId?: number | null
): Promise<OrgRow> {
  const body = await adminFetch<{ data?: unknown }>("/cost-centres", {
    method: "POST",
    body: { ...costCentreRowToApiPayload(row), ...(tenantNumericId ? { tenant_id: tenantNumericId } : {}) },
  });
  return apiCostCentreToOrgRow(pickData(body));
}

export async function updateCostCentre(
  _tenantPublicId: string,
  publicId: string,
  row: OrgRow,
  tenantNumericId?: number | null
): Promise<OrgRow> {
  const body = await adminFetch<{ data?: unknown }>(`/cost-centres/${enc(publicId)}`, {
    method: "PUT",
    body: { ...costCentreRowToApiPayload(row), ...(tenantNumericId ? { tenant_id: tenantNumericId } : {}) },
  });
  return apiCostCentreToOrgRow(pickData(body));
}

export async function deleteCostCentre(publicId: string): Promise<void> {
  await adminFetch(`/cost-centres/${enc(publicId)}`, { method: "DELETE" });
}
