import { ApiError } from "./errors";
import { adminFetch, adminGet, adminList, enc, pickData } from "./admin";
import { apiPlantToOrgRow, plantRowToApiPayload } from "./mappers";
import type { OrgRow } from "@/types/organization";

/** Plants client (PDF #349–354) via the /api/admin BFF proxy. */
export async function listPlants(_tenantPublicId: string, tenantNumericId?: number | null): Promise<OrgRow[]> {
  const { rows } = await adminList("/plants", {
    ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : {}),
    per_page: 100,
    page: 1,
  });
  return rows.map((row) => apiPlantToOrgRow(row));
}

export async function getPlant(publicId: string): Promise<OrgRow> {
  const raw = await adminGet<unknown>(`/plants/${enc(publicId)}`);
  if (!raw || typeof raw !== "object") throw new ApiError("Plant not found.", 404);
  return apiPlantToOrgRow(raw);
}

export async function createPlant(_tenantPublicId: string, row: OrgRow, tenantNumericId?: number | null): Promise<OrgRow> {
  const body = await adminFetch<{ data?: unknown }>("/plants", {
    method: "POST",
    body: { ...plantRowToApiPayload(row), ...(tenantNumericId ? { tenant_id: tenantNumericId } : {}) },
  });
  return apiPlantToOrgRow(pickData(body));
}

export async function updatePlant(
  _tenantPublicId: string,
  publicId: string,
  row: OrgRow,
  tenantNumericId?: number | null
): Promise<OrgRow> {
  const body = await adminFetch<{ data?: unknown }>(`/plants/${enc(publicId)}`, {
    method: "PUT",
    body: { ...plantRowToApiPayload(row), ...(tenantNumericId ? { tenant_id: tenantNumericId } : {}) },
  });
  return apiPlantToOrgRow(pickData(body));
}

export async function deletePlant(publicId: string): Promise<void> {
  await adminFetch(`/plants/${enc(publicId)}`, { method: "DELETE" });
}
