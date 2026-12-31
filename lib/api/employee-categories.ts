import { ApiError } from "./errors";
import { request } from "./request";
import { apiEmployeeCategoryToCategory, employeeCategoryToApiPayload } from "./mappers";
import type { EmployeeCategory, EmployeeCategoryFormValues } from "@/types/employees";

export async function listEmployeeCategories(): Promise<{ categories: EmployeeCategory[]; total: number }> {
  const body = await request<{ data?: unknown; total?: number }>("/api/employee-categories");
  const rows = Array.isArray(body?.data) ? body.data : [];
  return {
    categories: rows.map((row) => apiEmployeeCategoryToCategory(row)),
    total: typeof body?.total === "number" ? body.total : rows.length,
  };
}

export async function getEmployeeCategory(publicId: string): Promise<EmployeeCategory> {
  const body = await request<{ data?: unknown }>("/api/employee-categories/" + encodeURIComponent(publicId));
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object" || !("public_id" in raw || "id" in raw)) {
    throw new ApiError("Employee category not found.", 404);
  }
  return apiEmployeeCategoryToCategory(raw);
}

export async function createEmployeeCategory(values: EmployeeCategoryFormValues): Promise<EmployeeCategory> {
  const body = await request<{ data?: unknown }>("/api/employee-categories", {
    method: "POST",
    body: JSON.stringify(employeeCategoryToApiPayload(values, { includeCode: true })),
  });
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") throw new ApiError("Unexpected response from server.", 500);
  return apiEmployeeCategoryToCategory(raw);
}

export async function updateEmployeeCategory(
  publicId: string,
  values: EmployeeCategoryFormValues
): Promise<EmployeeCategory> {
  const body = await request<{ data?: unknown }>("/api/employee-categories/" + encodeURIComponent(publicId), {
    method: "PUT",
    body: JSON.stringify(employeeCategoryToApiPayload(values)),
  });
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") throw new ApiError("Unexpected response from server.", 500);
  return apiEmployeeCategoryToCategory(raw);
}

export async function deleteEmployeeCategory(publicId: string): Promise<void> {
  await request("/api/employee-categories/" + encodeURIComponent(publicId), { method: "DELETE" });
}
