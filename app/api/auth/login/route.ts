import { NextResponse } from "next/server";
import { apiFetch, setSessionCookie, type SessionUser } from "@/lib/api/server";

interface LoginPayload {
  identifier?: string;
  password?: string;
}

function pickString(source: Record<string, unknown> | null, ...keys: string[]): string | null {
  if (!source) return null;
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value) return value;
  }
  return null;
}

function pickNumber(source: Record<string, unknown> | null, ...keys: string[]): number | null {
  if (!source) return null;
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && /^\d+$/.test(value)) return Number(value);
  }
  return null;
}

export async function POST(req: Request) {
  let payload: LoginPayload;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid request body." }, { status: 400 });
  }

  const identifier = payload.identifier?.trim();
  const password = payload.password;
  if (!identifier || !password) {
    return NextResponse.json({ success: false, message: "Email/Employee ID and password are required." }, { status: 422 });
  }

  let up;
  try {
    up = await apiFetch("/login", { method: "POST", body: { identifier, password } });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }

  // Accept both top-level { token, user } and wrapped { data: { token, user } }.
  const root = up.body && typeof up.body === "object" ? (up.body as Record<string, unknown>) : null;
  const nested = root?.data && typeof root.data === "object" ? (root.data as Record<string, unknown>) : null;
  const token = pickString(root, "token") ?? pickString(nested, "token", "access_token");
  const apiUser =
    root?.user && typeof root.user === "object"
      ? (root.user as Record<string, unknown>)
      : nested?.user && typeof nested.user === "object"
        ? (nested.user as Record<string, unknown>)
        : null;

  if (!up.ok || !token || !apiUser) {
    const status = up.status >= 400 && up.status < 500 ? up.status : 502;
    const message = up.message || "Unable to sign in.";
    return NextResponse.json({ success: false, message, errors: up.errors }, { status });
  }

  const name = pickString(apiUser, "name", "full_name") ?? pickString(apiUser, "username") ?? identifier;
  const email = pickString(apiUser, "email") ?? identifier;
  const role = pickString(apiUser, "role", "roles") ?? "Admin";
  // Keep both the user id and the tenant id from the login response — use
  // whichever the backend provides (user object, wrapped data, or root).
  const tenantId =
    pickNumber(apiUser, "tenant_id", "tenantId") ??
    pickNumber(nested, "tenant_id", "tenantId") ??
    pickNumber(root, "tenant_id", "tenantId");

  const user: SessionUser = {
    id: typeof apiUser.id === "number" ? apiUser.id : undefined,
    // Keep both spellings in sync — the backend is migrating to `tenant_id`.
    tenantId,
    tenant_id: tenantId,
    name,
    email,
    role,
    username: pickString(apiUser, "username") ?? undefined,
    status: pickString(apiUser, "status") ?? undefined,
  };

  const res = NextResponse.json({ success: true, user });
  setSessionCookie(res, { token, user });
  return res;
}
