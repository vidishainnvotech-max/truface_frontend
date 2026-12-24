import { NextResponse } from "next/server";
import {
  apiFetch,
  getSession,
  pickRows,
  pickTotal,
  resolveCompanyNumericId,
  resolveTenantNumericId,
  unauthorized,
  upstreamErrorResponse,
} from "@/lib/api/server";

function isNumeric(value: unknown): boolean {
  return typeof value === "number" || (typeof value === "string" && /^\d+$/.test(value));
}

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return unauthorized();

  const url = new URL(req.url);
  const tenantPublicId = url.searchParams.get("tenant_public_id");
  const directTenantId = url.searchParams.get("tenant_id");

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
    up = await apiFetch(`/legal-entities${query}`, { token: session.token });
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

  // company_id must be the numeric company PK. Accept a ULID from the client
  // and resolve it server-side when the company row had no numeric id.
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

  let up;
  try {
    up = await apiFetch("/legal-entities", { method: "POST", token: session.token, body: payload });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (up.authFailure) return unauthorized();
  if (!up.ok) return upstreamErrorResponse(up);

  return NextResponse.json({ success: true, message: up.message, data: up.body?.data }, { status: 201 });
}
