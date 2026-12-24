import { NextResponse } from "next/server";
import {
  apiFetch,
  getSession,
  resolveBusinessUnitNumericId,
  resolveCompanyNumericId,
  resolveTenantNumericId,
  unauthorized,
  upstreamErrorResponse,
} from "@/lib/api/server";

type Ctx = { params: Promise<{ publicId: string }> };

function isNumeric(value: unknown): boolean {
  return typeof value === "number" || (typeof value === "string" && /^\d+$/.test(value));
}

export async function GET(req: Request, ctx: Ctx) {
  const { publicId } = await ctx.params;
  const session = await getSession();
  if (!session) return unauthorized();

  // The backend scopes the single-record lookup by tenant_id/company_id —
  // resolve whatever the client sent (public ids or numeric ids) and forward.
  const url = new URL(req.url);
  const tenantPublicId = url.searchParams.get("tenant_public_id");
  const directTenantId = url.searchParams.get("tenant_id");
  const companyPublicId = url.searchParams.get("company_public_id");
  const directCompanyId = url.searchParams.get("company_id");

  let tenantId: number | null = null;
  if (tenantPublicId) {
    tenantId = await resolveTenantNumericId(session.token, tenantPublicId);
    if (tenantId === null) {
      return NextResponse.json({ success: false, message: "Tenant not found." }, { status: 404 });
    }
  } else if (directTenantId && /^\d+$/.test(directTenantId)) {
    tenantId = Number(directTenantId);
  }

  let companyId: number | null = null;
  if (companyPublicId) {
    companyId = await resolveCompanyNumericId(session.token, companyPublicId);
    if (companyId === null) {
      return NextResponse.json({ success: false, message: "Company not found." }, { status: 404 });
    }
  } else if (directCompanyId && /^\d+$/.test(directCompanyId)) {
    companyId = Number(directCompanyId);
  }

  const params = new URLSearchParams();
  if (tenantId !== null) params.set("tenant_id", String(tenantId));
  if (companyId !== null) params.set("company_id", String(companyId));
  const qs = params.toString();

  let up;
  try {
    up = await apiFetch(`/business-units/${encodeURIComponent(publicId)}${qs ? `?${qs}` : ""}`, {
      token: session.token,
    });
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

  if (payload.company_id !== null && payload.company_id !== undefined && payload.company_id !== "") {
    if (!isNumeric(payload.company_id)) {
      const companyId = await resolveCompanyNumericId(session.token, String(payload.company_id));
      if (companyId === null) {
        return NextResponse.json({ success: false, message: "Company not found." }, { status: 404 });
      }
      payload.company_id = companyId;
    } else {
      payload.company_id = Number(payload.company_id);
    }
  }

  if (
    payload.parent_business_unit_id !== null &&
    payload.parent_business_unit_id !== undefined &&
    payload.parent_business_unit_id !== ""
  ) {
    if (!isNumeric(payload.parent_business_unit_id)) {
      const parentId = await resolveBusinessUnitNumericId(session.token, String(payload.parent_business_unit_id), {
        tenantId,
        companyId: isNumeric(payload.company_id) ? Number(payload.company_id) : null,
      });
      if (parentId === null) {
        return NextResponse.json({ success: false, message: "Parent business unit not found." }, { status: 404 });
      }
      payload.parent_business_unit_id = parentId;
    } else {
      payload.parent_business_unit_id = Number(payload.parent_business_unit_id);
    }
  } else {
    payload.parent_business_unit_id = null;
  }

  let up;
  try {
    up = await apiFetch(`/business-units/${encodeURIComponent(publicId)}`, {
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
    up = await apiFetch(`/business-units/${encodeURIComponent(publicId)}`, { method: "DELETE", token: session.token });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (up.authFailure) return unauthorized();
  if (!up.ok) return upstreamErrorResponse(up);

  return NextResponse.json({ success: true, message: up.message || "Business unit deleted successfully." });
}
