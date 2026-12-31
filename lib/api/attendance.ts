import * as React from "react";
import { ApiError } from "./errors";
import { request } from "./request";
import { apiAttendanceToRecord } from "./mappers";
import type { AttendanceApiRecord } from "@/types/attendance";

/**
 * Attendance API client (BFF-backed):
 *   GET  /api/attendance?tenant_id={n}          — list (optionally tenant-scoped)
 *   GET  /api/attendance/{publicId}?tenant_id={n} — single record
 *   POST /api/attendance/check-in   { tenant_id?, employee_public_id }
 *   POST /api/attendance/check-out  { tenant_id?, employee_public_id }
 * The BFF resolves the numeric tenant id (explicit → session → env).
 */
export interface AttendanceListParams {
  status?: string;
  employeeId?: string | number;
  companyId?: string | number;
  search?: string;
  from?: string;
  to?: string;
  perPage?: number;
  page?: number;
}

export async function listAttendance(
  tenantNumericId?: number | null,
  params: AttendanceListParams = {}
): Promise<{
  records: AttendanceApiRecord[];
  total: number;
}> {
  const usp = new URLSearchParams();
  if (tenantNumericId !== null && tenantNumericId !== undefined) usp.set("tenant_id", String(tenantNumericId));
  if (params.status) usp.set("status", params.status);
  if (params.employeeId !== undefined && params.employeeId !== "") usp.set("employee_id", String(params.employeeId));
  if (params.companyId !== undefined && params.companyId !== "") usp.set("company_id", String(params.companyId));
  if (params.search) usp.set("search", params.search);
  if (params.from) usp.set("from", params.from);
  if (params.to) usp.set("to", params.to);
  if (params.perPage) usp.set("per_page", String(params.perPage));
  if (params.page) usp.set("page", String(params.page));
  const qs = usp.toString() ? `?${usp.toString()}` : "";
  const body = await request<{ data?: unknown; total?: number }>("/api/attendance" + qs);
  const rows = Array.isArray(body?.data) ? body.data : [];
  return {
    records: rows.map((row) => apiAttendanceToRecord(row)),
    total: typeof body?.total === "number" ? body.total : rows.length,
  };
}

/** Fetch a single attendance record by its public id. */
export async function getAttendance(
  publicId: string,
  tenantNumericId?: number | null
): Promise<AttendanceApiRecord> {
  const qs =
    tenantNumericId !== null && tenantNumericId !== undefined ? `?tenant_id=${tenantNumericId}` : "";
  const body = await request<{ data?: unknown }>("/api/attendance/" + encodeURIComponent(publicId) + qs);
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") {
    throw new ApiError("Attendance record not found.", 404);
  }
  return apiAttendanceToRecord(raw);
}

/** Manual check-in for an employee (by public id). */
export async function checkInAttendance(
  employeePublicId: string,
  tenantNumericId?: number | null
): Promise<AttendanceApiRecord> {
  const body = await request<{ data?: unknown }>("/api/attendance/check-in", {
    method: "POST",
    body: JSON.stringify({
      employee_public_id: employeePublicId,
      ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : {}),
    }),
  });
  return apiAttendanceToRecord(body?.data);
}

/** Manual check-out for an employee (by public id). */
export async function checkOutAttendance(
  employeePublicId: string,
  tenantNumericId?: number | null
): Promise<AttendanceApiRecord> {
  const body = await request<{ data?: unknown }>("/api/attendance/check-out", {
    method: "POST",
    body: JSON.stringify({
      employee_public_id: employeePublicId,
      ...(tenantNumericId !== null && tenantNumericId !== undefined ? { tenant_id: tenantNumericId } : {}),
    }),
  });
  return apiAttendanceToRecord(body?.data);
}

export interface ManualAttendanceInput {
  employeePublicId: string;
  attendanceDate: string;
  status: string;
  remarks?: string;
  checkInAt?: string;
  checkOutAt?: string;
  /** Required when correcting an existing record (PDF #101). */
  recordVersion?: number;
  tenantId?: number | null;
}

/** Add or correct an attendance record (PDF #101: POST /attendance/manual). */
export async function manualAttendance(input: ManualAttendanceInput): Promise<AttendanceApiRecord> {
  const body = await request<{ data?: unknown }>("/api/attendance/manual", {
    method: "POST",
    body: JSON.stringify({
      employee_public_id: input.employeePublicId,
      attendance_date: input.attendanceDate,
      status: input.status,
      ...(input.remarks?.trim() ? { remarks: input.remarks.trim() } : {}),
      ...(input.checkInAt ? { check_in_at: input.checkInAt } : {}),
      ...(input.checkOutAt ? { check_out_at: input.checkOutAt } : {}),
      ...(input.recordVersion !== undefined ? { record_version: input.recordVersion } : {}),
      ...(input.tenantId !== null && input.tenantId !== undefined ? { tenant_id: input.tenantId } : {}),
    }),
  });
  return apiAttendanceToRecord(body?.data);
}

export interface UseAttendanceResult {
  record: AttendanceApiRecord | null;
  loading: boolean;
  notFound: boolean;
  error: string | null;
  reload: () => void;
}

interface AttendanceState {
  key: string;
  record: AttendanceApiRecord | null;
  notFound: boolean;
  error: string | null;
}

/** Load one attendance record by public id (mirrors useDevice). */
export function useAttendanceRecord(
  publicId: string,
  tenantNumericId?: number | null
): UseAttendanceResult {
  const [state, setState] = React.useState<AttendanceState | null>(null);
  const [tick, setTick] = React.useState(0);
  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    let cancelled = false;
    const key = `${publicId}#${tenantNumericId ?? ""}#${tick}`;
    getAttendance(publicId, tenantNumericId)
      .then((r) => {
        if (!cancelled) setState({ key, record: r, notFound: false, error: null });
      })
      .catch((err) => {
        if (cancelled) return;
        const notFound = err instanceof ApiError && err.status === 404;
        const error = notFound ? null : err instanceof Error ? err.message : "Failed to load attendance record.";
        setState({ key, record: null, notFound, error });
      });
    return () => {
      cancelled = true;
    };
  }, [publicId, tenantNumericId, tick]);

  const key = `${publicId}#${tenantNumericId ?? ""}#${tick}`;
  const loading = state?.key !== key;
  return {
    record: loading ? null : state?.record ?? null,
    loading,
    notFound: !loading && (state?.notFound ?? false),
    error: loading ? null : state?.error ?? null,
    reload,
  };
}
