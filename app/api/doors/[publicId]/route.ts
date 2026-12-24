import { NextResponse } from "next/server";
import {
  apiFetch,
  getSession,
  isNumericId,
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

type Ctx = { params: Promise<{ publicId: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { publicId } = await ctx.params;
  const session = await getSession();
  if (!session) return unauthorized();

  let up;
  try {
    up = await apiFetch(`/doors/${encodeURIComponent(publicId)}`, { token: session.token });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (up.authFailure) return unauthorized();
  if (!up.ok) return upstreamErrorResponse(up);

  return NextResponse.json({ success: true, message: up.message, data: up.body?.data ?? up.body });
}

export async function PUT(req: Request, ctx: Ctx) {
  const { publicId } = await ctx.params;
  const session = await getSession();
  if (!session) return unauthorized();

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ success: false, message: "Invalid request body." }, { status: 400 });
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
    up = await apiFetch(`/doors/${encodeURIComponent(publicId)}`, {
      method: "PUT",
      token: session.token,
      body: payload,
    });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (up.authFailure) return unauthorized();
  if (!up.ok) return upstreamErrorResponse(up);

  return NextResponse.json({ success: true, message: up.message, data: up.body?.data });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { publicId } = await ctx.params;
  const session = await getSession();
  if (!session) return unauthorized();

  let up;
  try {
    up = await apiFetch(`/doors/${encodeURIComponent(publicId)}`, { method: "DELETE", token: session.token });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (up.authFailure) return unauthorized();
  if (!up.ok) return upstreamErrorResponse(up);

  return NextResponse.json({ success: true, message: up.message || "Door deleted successfully." });
}
