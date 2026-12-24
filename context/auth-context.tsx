"use client";

import * as React from "react";
import { ApiError } from "@/lib/api/errors";

export interface AuthUser {
  id?: number;
  /** Numeric tenant id from the login response, when the backend provides it. */
  tenantId?: number | null;
  /** Snake_case alias of `tenantId` (the backend is migrating to `tenant_id`). Both are kept in sync. */
  tenant_id?: number | null;
  name: string;
  email: string;
  role: string;
  avatar?: string | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

/** Sync `tenantId` / `tenant_id` so consumers can read either spelling. */
function normalizeUser(user: AuthUser): AuthUser {
  const tenantId = user.tenant_id ?? user.tenantId ?? null;
  return { ...user, tenantId, tenant_id: tenantId };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (!cancelled && body?.user) setUser(normalizeUser(body.user));
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = React.useCallback(async (identifier: string, password: string) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, password }),
    });

    let body: { user?: AuthUser; message?: string; errors?: Record<string, string[]> } | null = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }

    if (!res.ok || !body?.user) {
      throw new ApiError(body?.message || "Invalid email or password", res.status, body?.errors);
    }
    setUser(normalizeUser(body.user));
  }, []);

  const logout = React.useCallback(() => {
    fetch("/api/auth/logout", { method: "POST" })
      .catch(() => {})
      .finally(() => {
        setUser(null);
        window.location.href = "/admin-login";
      });
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
