import { NextResponse } from "next/server";
import {
  apiFetch,
  getSession,
  pickData,
  unauthorized,
  upstreamErrorResponse,
} from "@/lib/api/server";

type Params = { params: Promise<{ publicId: string }> };

/** GET /api/employee-categories/:publicId */
export async function GET(_req: Request, { params }: Params) {
  const session = await getSession();
  if (!session) return unauthorized();
  const { publicId } = await params;

  let up;
  try {
    up = await apiFetch(`/employee-categories/${encodeURIComponent(publicId)}`, { token: session.token });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (!up.ok) return upstreamErrorResponse(up);

  return NextResponse.json({ success: true, data: pickData(up.body) });
}

/** PUT /api/employee-categories/:publicId */
export async function PUT(req: Request, { params }: Params) {
  const session = await getSession();
  if (!session) return unauthorized();
  const { publicId } = await params;

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ success: false, message: "Invalid request body." }, { status: 400 });
  }

  let up;
  try {
    up = await apiFetch(`/employee-categories/${encodeURIComponent(publicId)}`, {
      method: "PUT",
      token: session.token,
      body: payload,
    });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (!up.ok) return upstreamErrorResponse(up);

  return NextResponse.json({ success: true, data: pickData(up.body) });
}

/** DELETE /api/employee-categories/:publicId */
export async function DELETE(_req: Request, { params }: Params) {
  const session = await getSession();
  if (!session) return unauthorized();
  const { publicId } = await params;

  let up;
  try {
    up = await apiFetch(`/employee-categories/${encodeURIComponent(publicId)}`, {
      method: "DELETE",
      token: session.token,
    });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (!up.ok) return upstreamErrorResponse(up);

  return NextResponse.json({ success: true });
}
