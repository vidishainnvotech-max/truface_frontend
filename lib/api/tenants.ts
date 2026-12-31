import * as React from "react";
import { ApiError } from "./errors";
import { adminFetch, adminList, enc, pickData } from "./admin";
import { apiTenantToTenant } from "./mappers";
import type { Tenant } from "@/types/tenants";

/**
 * Tenants client (PDF #1–2: list + detail only — the backend exposes no
 * tenant create/update/delete endpoint). Goes through the /api/admin BFF
 * proxy, so tenant scoping/permissions are enforced server-side.
 */
export async function listTenants(): Promise<{ tenants: Tenant[]; total: number }> {
  const { rows, total } = await adminList("/tenants", { per_page: 100, page: 1 });
  return { tenants: rows.map((row) => apiTenantToTenant(row)), total };
}

export async function getTenant(id: string): Promise<Tenant> {
  const body = await adminFetch<{ data?: unknown }>(`/tenants/${enc(id)}`);
  const raw = pickData(body);
  if (!raw || typeof raw !== "object" || !("public_id" in raw || "id" in raw)) {
    throw new ApiError("Tenant not found.", 404);
  }
  return apiTenantToTenant(raw);
}

export interface UseTenantResult {
  tenant: Tenant | null;
  loading: boolean;
  notFound: boolean;
  error: string | null;
  reload: () => void;
}

interface TenantState {
  key: string;
  tenant: Tenant | null;
  notFound: boolean;
  error: string | null;
}

export function useTenant(id: string): UseTenantResult {
  const [state, setState] = React.useState<TenantState | null>(null);
  const [tick, setTick] = React.useState(0);
  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    let cancelled = false;
    const key = `${id}#${tick}`;
    getTenant(id)
      .then((t) => {
        if (!cancelled) setState({ key, tenant: t, notFound: false, error: null });
      })
      .catch((err) => {
        if (cancelled) return;
        const notFound = err instanceof ApiError && err.status === 404;
        const error = notFound ? null : err instanceof Error ? err.message : "Failed to load tenant.";
        setState({ key, tenant: null, notFound, error });
      });
    return () => {
      cancelled = true;
    };
  }, [id, tick]);

  const key = `${id}#${tick}`;
  const loading = state?.key !== key;
  return {
    tenant: loading ? null : state?.tenant ?? null,
    loading,
    notFound: !loading && (state?.notFound ?? false),
    error: loading ? null : state?.error ?? null,
    reload,
  };
}
