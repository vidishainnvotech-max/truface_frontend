import { NextResponse } from "next/server";
import {
  apiFetch,
  configuredTenantId,
  getSession,
  isNumericId,
  resolveTenantNumericId,
  unauthorized,
  upstreamErrorResponse,
  type SessionUser,
} from "@/lib/api/server";

function sessionTenant(user: SessionUser): number | null {
  const t = user.tenant_id ?? user.tenantId ?? null;
  return typeof t === "number" && Number.isFinite(t) ? t : configuredTenantId();
}

/**
 * POST /api/attendance/manual — add or correct attendance (PDF #101).
 * Body: employee_public_id, attendance_date, status, remarks?, check_in_at?,
 * check_out_at?, record_version? (required on edits), tenant_id (super admin).
 */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return unauthorized();

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ success: false, message: "Invalid request body." }, { status: 400 });
  }

  const employeePublicId = typeof payload.employee_public_id === "string" ? payload.employee_public_id : "";
  if (!employeePublicId) {
    return NextResponse.json({ success: false, message: "employee_public_id is required." }, { status: 422 });
  }
  if (typeof payload.attendance_date !== "string" || !payload.attendance_date) {
    return NextResponse.json({ success: false, message: "attendance_date is required." }, { status: 422 });
  }
  if (typeof payload.status !== "string" || !payload.status) {
    return NextResponse.json({ success: false, message: "status is required." }, { status: 422 });
  }

  const tenantPublicId = typeof payload.tenant_public_id === "string" ? payload.tenant_public_id : "";
  delete payload.tenant_public_id;

  let tenantId: number | null = null;
  if (tenantPublicId) {
    tenantId = await resolveTenantNumericId(session.token, tenantPublicId);
    if (tenantId === null) {
      return NextResponse.json({ success: false, message: "Tenant not found." }, { status: 404 });
    }
  } else if (isNumericId(payload.tenant_id)) {
    tenantId = Number(payload.tenant_id);
  }
  tenantId ??= sessionTenant(session.user);
  if (tenantId !== null) payload.tenant_id = tenantId;
  payload.employee_public_id = employeePublicId;

  let up;
  try {
    up = await apiFetch("/attendance/manual", { method: "POST", token: session.token, body: payload });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (up.authFailure) return unauthorized();
  if (!up.ok) return upstreamErrorResponse(up);

  return NextResponse.json(
    { success: true, message: up.message, data: up.body?.data },
    { status: up.status === 201 || up.status === 200 ? up.status : 201 }
  );
}
