import { NextResponse } from "next/server";
import {
  apiFetch,
  configuredTenantId,
  getSession,
  resolveTenantNumericId,
  unauthorized,
  upstreamErrorResponse,
  type SessionUser,
} from "@/lib/api/server";

type Ctx = { params: Promise<{ publicId: string }> };

function sessionTenant(user: SessionUser): number | null {
  const t = user.tenant_id ?? user.tenantId ?? null;
  return typeof t === "number" && Number.isFinite(t) ? t : configuredTenantId();
}

/**
 * GET /api/attendance/{publicId} — single record details.
 * Accepts `tenant_public_id` (resolved) or numeric `tenant_id`
 * (falls back to the session tenant, then NEXT_PUBLIC_TENANT_ID).
 */
export async function GET(req: Request, ctx: Ctx) {
  const { publicId } = await ctx.params;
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
  tenantId ??= sessionTenant(session.user);

  const query = tenantId !== null ? `?tenant_id=${tenantId}` : "";
  let up;
  try {
    up = await apiFetch(`/attendance/${encodeURIComponent(publicId)}${query}`, { token: session.token });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (up.authFailure) return unauthorized();
  if (!up.ok) return upstreamErrorResponse(up);

  return NextResponse.json({ success: true, message: up.message, data: up.body?.data ?? up.body });
}
