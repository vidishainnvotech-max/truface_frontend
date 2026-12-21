import * as React from "react";
import { ApiError } from "./errors";
import { request } from "./request";
import { apiEmployeeToEmployee, employeeFormToApiPayload } from "./mappers";
import type { Employee, EmployeeFormValues } from "@/types/employees";

export async function listEmployees(): Promise<{ employees: Employee[]; total: number }> {
  const body = await request<{ data?: unknown; total?: number }>("/api/employees");
  const rows = Array.isArray(body?.data) ? body.data : [];
  return {
    employees: rows.map((row) => apiEmployeeToEmployee(row)),
    total: typeof body?.total === "number" ? body.total : rows.length,
  };
}

export async function getEmployee(publicId: string): Promise<Employee> {
  const body = await request<{ data?: unknown }>("/api/employees/" + encodeURIComponent(publicId));
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object" || !("public_id" in raw || "id" in raw)) {
    throw new ApiError("Employee not found.", 404);
  }
  return apiEmployeeToEmployee(raw);
}

/** Create — includes password fields; tenant_id is injected by the BFF. */
export async function createEmployee(values: EmployeeFormValues): Promise<Employee> {
  const body = await request<{ data?: unknown }>("/api/employees", {
    method: "POST",
    body: JSON.stringify(employeeFormToApiPayload(values, { includePassword: true })),
  });
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") throw new ApiError("Unexpected response from server.", 500);
  return apiEmployeeToEmployee(raw);
}

/** Full update (PUT) — password fields are never sent on update. */
export async function updateEmployee(publicId: string, values: EmployeeFormValues): Promise<Employee> {
  const body = await request<{ data?: unknown }>("/api/employees/" + encodeURIComponent(publicId), {
    method: "PUT",
    body: JSON.stringify(employeeFormToApiPayload(values)),
  });
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") throw new ApiError("Unexpected response from server.", 500);
  return apiEmployeeToEmployee(raw);
}

/** Partial update (PATCH) — e.g. { current_status: "inactive" }. */
export async function patchEmployee(
  publicId: string,
  patch: Partial<Pick<Employee, "status">> & Record<string, unknown>
): Promise<void> {
  await request("/api/employees/" + encodeURIComponent(publicId), {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export async function deleteEmployee(publicId: string): Promise<void> {
  await request("/api/employees/" + encodeURIComponent(publicId), { method: "DELETE" });
}

export interface UseEmployeeResult {
  employee: Employee | null;
  loading: boolean;
  notFound: boolean;
  error: string | null;
  reload: () => void;
}

interface EmployeeState {
  key: string;
  employee: Employee | null;
  notFound: boolean;
  error: string | null;
}

export function useEmployee(publicId: string): UseEmployeeResult {
  const [state, setState] = React.useState<EmployeeState | null>(null);
  const [tick, setTick] = React.useState(0);
  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    let cancelled = false;
    const key = `${publicId}#${tick}`;
    getEmployee(publicId)
      .then((e) => {
        if (!cancelled) setState({ key, employee: e, notFound: false, error: null });
      })
      .catch((err) => {
        if (cancelled) return;
        const notFound = err instanceof ApiError && err.status === 404;
        const error = notFound ? null : err instanceof Error ? err.message : "Failed to load employee.";
        setState({ key, employee: null, notFound, error });
      });
    return () => {
      cancelled = true;
    };
  }, [publicId, tick]);

  const key = `${publicId}#${tick}`;
  const loading = state?.key !== key;
  return {
    employee: loading ? null : state?.employee ?? null,
    loading,
    notFound: !loading && (state?.notFound ?? false),
    error: loading ? null : state?.error ?? null,
    reload,
  };
}
