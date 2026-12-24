import { NextResponse } from "next/server";
import {
  apiFetch,
  getSession,
  resolveBusinessUnitNumericId,
  resolveCompanyNumericId,
  resolveLegalEntityNumericId,
  resolveTenantNumericId,
  unauthorized,
  upstreamErrorResponse,
} from "@/lib/api/server";

type Ctx = { params: Promise<{ publicId: string }> };

function isNumeric(value: unknown): boolean {
  return typeof value === "number" || (typeof value === "string" && /^\d+$/.test(value));
}

type FkResult = { ok: true; value: number | null } | { ok: false; response: NextResponse };

/** Optional numeric FK (company / legal entity / business unit); ULIDs resolve server-side. */
async function resolveOptionalFk(
  token: string,
  value: unknown,
  label: string,
  resolve: (token: string, publicId: string) => Promise<number | null>
): Promise<FkResult> {
  if (value === null || value === undefined || value === "") return { ok: true, value: null };
  if (isNumeric(value)) return { ok: true, value: Number(value) };
  const id = await resolve(token, String(value));
  if (id === null) {
    return {
      ok: false,
      response: NextResponse.json({ success: false, message: `${label} not found.` }, { status: 404 }),
    };
  }
  return { ok: true, value: id };
}

export async function GET(_req: Request, ctx: Ctx) {
  const { publicId } = await ctx.params;
  const session = await getSession();
  if (!session) return unauthorized();

  let up;
  try {
    up = await apiFetch(`/branches/${encodeURIComponent(publicId)}`, { token: session.token });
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
  } else if (isNumeric(payload.tenant_id)) {
    tenantId = Number(payload.tenant_id);
  }
  if (tenantId === null) {
    return NextResponse.json({ success: false, message: "tenant_public_id is required." }, { status: 400 });
  }
  payload.tenant_id = tenantId;

  const company = await resolveOptionalFk(session.token, payload.company_id, "Company", resolveCompanyNumericId);
  if (!company.ok) return company.response;
  payload.company_id = company.value;

  const legalEntity = await resolveOptionalFk(
    session.token,
    payload.legal_entity_id,
    "Legal entity",
    resolveLegalEntityNumericId
  );
  if (!legalEntity.ok) return legalEntity.response;
  payload.legal_entity_id = legalEntity.value;

  const businessUnit = await resolveOptionalFk(
    session.token,
    payload.business_unit_id,
    "Business unit",
    resolveBusinessUnitNumericId
  );
  if (!businessUnit.ok) return businessUnit.response;
  payload.business_unit_id = businessUnit.value;

  let up;
  try {
    up = await apiFetch(`/branches/${encodeURIComponent(publicId)}`, {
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
    up = await apiFetch(`/branches/${encodeURIComponent(publicId)}`, { method: "DELETE", token: session.token });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (up.authFailure) return unauthorized();
  if (!up.ok) return upstreamErrorResponse(up);

  return NextResponse.json({ success: true, message: up.message || "Branch deleted successfully." });
}
