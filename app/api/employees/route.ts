import { NextResponse } from "next/server";
import {
  apiFetch,
  configuredTenantId,
  getSession,
  pickData,
  pickRows,
  pickTotal,
  unauthorized,
  upstreamErrorResponse,
} from "@/lib/api/server";

/** GET /api/employees — list (scoped to NEXT_PUBLIC_TENANT_ID when set). */
export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return unauthorized();

  const url = new URL(req.url);
  const params = new URLSearchParams();
  const q = url.searchParams.get("q");
  const tenantParam = url.searchParams.get("tenant_id");
  const tenantId = tenantParam ? Number(tenantParam) : configuredTenantId();
  if (q) params.set("q", q);
  if (tenantId !== null && Number.isFinite(tenantId)) params.set("tenant_id", String(tenantId));

  const query = params.toString();
  let up;
  try {
    up = await apiFetch(`/employees${query ? `?${query}` : ""}`, { token: session.token });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (!up.ok) return upstreamErrorResponse(up);

  const rows = pickRows(up.body);
  return NextResponse.json({ success: true, data: rows, total: pickTotal(up.body, rows.length) });
}

/** POST /api/employees — create. tenant_id injected from env when absent. */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return unauthorized();

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ success: false, message: "Invalid request body." }, { status: 400 });
  }

  if (payload.tenant_id === undefined || payload.tenant_id === null) {
    const tenantId = configuredTenantId();
    if (tenantId !== null) payload.tenant_id = tenantId;
  }

  let up;
  try {
    up = await apiFetch("/employees", { method: "POST", token: session.token, body: payload });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (!up.ok) return upstreamErrorResponse(up);

  return NextResponse.json({ success: true, data: pickData(up.body) }, { status: 201 });
}
