import { NextResponse } from "next/server";
import { apiBaseUrl, getSession, unauthorized } from "@/lib/api/server";

/**
 * Catch-all BFF proxy: `/api/admin/<backend-path>` → `<API_BASE_URL>/<backend-path>`
 * with the session bearer token attached server-side.
 *
 * This is the integration point for every backend endpoint in `admin api.pdf`
 * that does not have a dedicated BFF route (access control, contractors,
 * payroll, users/roles, firmware, …). Bodies are forwarded verbatim (JSON or
 * multipart), and responses pass through untouched — including CSV/PDF/image
 * downloads and non-`{data}` envelope shapes used by payroll (`data.data`),
 * attendance reports and company policies.
 */

// export const dynamic = "force-dynamic";

type Params = { params: Promise<{ path: string[] }> };

async function proxy(req: Request, { params }: Params, method: string): Promise<Response> {
  const session = await getSession();
  if (!session) return unauthorized();

  const segments = (await params).path ?? [];
  if (segments.length === 0 || segments.some((s) => !s || s === "." || s === "..")) {
    return NextResponse.json({ success: false, message: "Invalid API path." }, { status: 400 });
  }

  const incoming = new URL(req.url);
  const query = new URLSearchParams(incoming.searchParams);

  // Super-admin-only endpoints must receive `tenant_id` as a query param; when
  // the caller did not supply one, fall back to the signed-in user's tenant.
  // Tenant-admin tokens are scoped server-side, so this is a no-op for them.
  const tenantId = session.user.tenant_id ?? session.user.tenantId ?? null;
  if (method === "GET" && tenantId !== null && tenantId !== undefined && !query.has("tenant_id")) {
    query.set("tenant_id", String(tenantId));
  }

  const qs = query.toString();
  const upstreamPath = `/${segments.map((s) => encodeURIComponent(s)).join("/")}${qs ? `?${qs}` : ""}`;

  const headers: Record<string, string> = {
    Accept: req.headers.get("accept") ?? "application/json",
  };
  headers.Authorization = `Bearer ${session.token}`;
  const contentType = req.headers.get("content-type");
  if (contentType) headers["Content-Type"] = contentType;

  let bodyBuffer: ArrayBuffer | undefined;
  if (method !== "GET" && method !== "HEAD") {
    bodyBuffer = await req.arrayBuffer();
  }

  let upstream: Response;
  try {
    upstream = await fetch(apiBaseUrl() + upstreamPath, {
      method,
      headers,
      body: bodyBuffer,
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }

  if (upstream.status === 401) return unauthorized();

  const outHeaders = new Headers();
  const outType = upstream.headers.get("content-type");
  if (outType) outHeaders.set("Content-Type", outType);
  const disposition = upstream.headers.get("content-disposition");
  if (disposition) outHeaders.set("Content-Disposition", disposition);

  const outBody = await upstream.arrayBuffer();
  return new Response(outBody, { status: upstream.status, headers: outHeaders });
}

export async function GET(req: Request, ctx: Params): Promise<Response> {
  return proxy(req, ctx, "GET");
}
export async function POST(req: Request, ctx: Params): Promise<Response> {
  return proxy(req, ctx, "POST");
}
export async function PUT(req: Request, ctx: Params): Promise<Response> {
  return proxy(req, ctx, "PUT");
}
export async function PATCH(req: Request, ctx: Params): Promise<Response> {
  return proxy(req, ctx, "PATCH");
}
export async function DELETE(req: Request, ctx: Params): Promise<Response> {
  return proxy(req, ctx, "DELETE");
}
