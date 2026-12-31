import { ApiError } from "./errors";
import { request } from "./request";
import { apiEmployeeGroupToGroup, employeeGroupToApiPayload } from "./mappers";
import type { EmployeeGroup, EmployeeGroupFormValues } from "@/types/employees";

export async function listEmployeeGroups(): Promise<{ groups: EmployeeGroup[]; total: number }> {
  const body = await request<{ data?: unknown; total?: number }>("/api/employee-groups");
  const rows = Array.isArray(body?.data) ? body.data : [];
  return {
    groups: rows.map((row) => apiEmployeeGroupToGroup(row)),
    total: typeof body?.total === "number" ? body.total : rows.length,
  };
}

export async function getEmployeeGroup(publicId: string): Promise<EmployeeGroup> {
  const body = await request<{ data?: unknown }>("/api/employee-groups/" + encodeURIComponent(publicId));
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object" || !("public_id" in raw || "id" in raw)) {
    throw new ApiError("Employee group not found.", 404);
  }
  return apiEmployeeGroupToGroup(raw);
}

export async function createEmployeeGroup(values: EmployeeGroupFormValues): Promise<EmployeeGroup> {
  const body = await request<{ data?: unknown }>("/api/employee-groups", {
    method: "POST",
    body: JSON.stringify(employeeGroupToApiPayload(values, { includeCode: true })),
  });
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") throw new ApiError("Unexpected response from server.", 500);
  return apiEmployeeGroupToGroup(raw);
}

export async function updateEmployeeGroup(
  publicId: string,
  values: EmployeeGroupFormValues
): Promise<EmployeeGroup> {
  const body = await request<{ data?: unknown }>("/api/employee-groups/" + encodeURIComponent(publicId), {
    method: "PUT",
    body: JSON.stringify(employeeGroupToApiPayload(values)),
  });
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") throw new ApiError("Unexpected response from server.", 500);
  return apiEmployeeGroupToGroup(raw);
}

export async function deleteEmployeeGroup(publicId: string): Promise<void> {
  await request("/api/employee-groups/" + encodeURIComponent(publicId), { method: "DELETE" });
}
