import { ApiError } from "./errors";

interface ErrorBody {
  message?: string;
  errors?: Record<string, string[]>;
}

/** Shared client-side fetch wrapper: JSON in/out, 401 → login redirect, ApiError with field errors. */
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });

  if (res.status === 401) {
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/admin-login")) {
      window.location.href = "/admin-login";
    }
    throw new ApiError("Session expired. Please sign in again.", 401);
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    const errBody = (body ?? {}) as ErrorBody;
    throw new ApiError(errBody.message || `Request failed (${res.status})`, res.status, errBody.errors);
  }
  return body as T;
}
