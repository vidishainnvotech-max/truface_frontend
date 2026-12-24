import { NextResponse } from "next/server";
import {
  apiFetch,
  getSession,
  isNumericId,
  pickRows,
  pickTotal,
  resolveBuildingNumericId,
  resolveCompanyNumericId,
  resolveFloorNumericId,
  resolveGateNumericId,
  resolveLocationNumericId,
  resolveOptionalFk,
  resolveTenantNumericId,
  resolveZoneNumericId,
  unauthorized,
  upstreamErrorResponse,
} from "@/lib/api/server";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return unauthorized();

  const url = new URL(req.url);
  const tenantPublicId = url.searchParams.get("tenant_public_id");
  const directTenantId = url.searchParams.get("tenant_id");

  // Prefer server-side resolution from the tenant public id; only trust an
  // explicit numeric tenant_id when no public id was supplied.
  let tenantId: number | null = null;
  if (tenantPublicId) {
    tenantId = await resolveTenantNumericId(session.token, tenantPublicId);
    if (tenantId === null) {
      return NextResponse.json({ success: false, message: "Tenant not found." }, { status: 404 });
    }
  } else if (directTenantId && /^\d+$/.test(directTenantId)) {
    tenantId = Number(directTenantId);
  }

  const query = tenantId !== null ? `?tenant_id=${tenantId}` : "";

  let up;
  try {
    up = await apiFetch(`/doors${query}`, { token: session.token });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (up.authFailure) return unauthorized();
  if (!up.ok) return upstreamErrorResponse(up);

  const rows = pickRows(up.body);
  const total = pickTotal(up.body, rows.length);

  return NextResponse.json({ success: true, data: rows, total });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return unauthorized();

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ success: false, message: "Invalid request body." }, { status: 400 });
  }

  // Resolve the numeric tenant id server-side from the public id — the client
  // only holds the ULID, never the backend integer id.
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
  if (tenantId === null) {
    return NextResponse.json({ success: false, message: "tenant_public_id is required." }, { status: 400 });
  }
  payload.tenant_id = tenantId;

  const fks: Array<[string, string, (token: string, id: string) => Promise<number | null>]> = [
    ["company_id", "Company", resolveCompanyNumericId],
    ["location_id", "Location", resolveLocationNumericId],
    ["gate_id", "Gate", resolveGateNumericId],
    ["building_id", "Building", resolveBuildingNumericId],
    ["floor_id", "Floor", resolveFloorNumericId],
    ["zone_id", "Zone", resolveZoneNumericId],
  ];
  for (const [field, label, resolve] of fks) {
    const result = await resolveOptionalFk(session.token, payload[field], label, resolve);
    if (!result.ok) return result.response;
    payload[field] = result.value;
  }

  let up;
  try {
    up = await apiFetch("/doors", { method: "POST", token: session.token, body: payload });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (up.authFailure) return unauthorized();
  if (!up.ok) return upstreamErrorResponse(up);

  return NextResponse.json({ success: true, message: up.message, data: up.body?.data }, { status: 201 });
}
