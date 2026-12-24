import * as React from "react";
import { ApiError } from "./errors";
import { request } from "./request";
import { apiDeviceToDevice, deviceFormToApiPayload } from "./mappers";
import type { Device, DeviceFormValues } from "@/types/devices";

/**
 * List devices. When a tenant is supplied the BFF forwards it as
 * GET /devices?tenant_id={id} (resolved from the tenant public id when only
 * the ULID is available); with no argument every device is returned.
 * Mirrors the super-admin devices API.
 */
export async function listDevices(tenantPublicId?: string, tenantNumericId?: number | null): Promise<Device[]> {
  const params = new URLSearchParams();
  if (tenantNumericId !== null && tenantNumericId !== undefined) params.set("tenant_id", String(tenantNumericId));
  else if (tenantPublicId) params.set("tenant_public_id", tenantPublicId);
  const qs = params.toString();
  const body = await request<{ data?: unknown }>("/api/devices" + (qs ? `?${qs}` : ""));
  const rows = Array.isArray(body?.data) ? body.data : [];
  return rows.map((row) => apiDeviceToDevice(row));
}

/** Fetch a single device by public_id. */
export async function getDevice(publicId: string): Promise<Device> {
  const body = await request<{ data?: unknown }>("/api/devices/" + encodeURIComponent(publicId));
  const raw = body?.data ?? body;
  if (!raw || typeof raw !== "object") {
    throw new ApiError("Device not found.", 404);
  }
  return apiDeviceToDevice(raw);
}

/** Create a device; returns the server row (with id/public_id/created_at). */
export async function createDevice(values: DeviceFormValues): Promise<Device> {
  const body = await request<{ data?: unknown }>("/api/devices", {
    method: "POST",
    body: JSON.stringify(deviceFormToApiPayload(values)),
  });
  return apiDeviceToDevice(body?.data);
}

/** Update a device by public_id; returns the server row. */
export async function updateDevice(publicId: string, values: DeviceFormValues): Promise<Device> {
  const body = await request<{ data?: unknown }>("/api/devices/" + encodeURIComponent(publicId), {
    method: "PUT",
    body: JSON.stringify(deviceFormToApiPayload(values)),
  });
  return apiDeviceToDevice(body?.data);
}

/** Delete a device by public_id. */
export async function deleteDevice(publicId: string): Promise<void> {
  await request("/api/devices/" + encodeURIComponent(publicId), { method: "DELETE" });
}

export interface UseDeviceResult {
  device: Device | null;
  loading: boolean;
  notFound: boolean;
  error: string | null;
  reload: () => void;
}

interface DeviceState {
  key: string;
  device: Device | null;
  notFound: boolean;
  error: string | null;
}

/** Load one device by public_id (mirrors useTenant). */
export function useDevice(publicId: string): UseDeviceResult {
  const [state, setState] = React.useState<DeviceState | null>(null);
  const [tick, setTick] = React.useState(0);
  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    let cancelled = false;
    const key = `${publicId}#${tick}`;
    getDevice(publicId)
      .then((d) => {
        if (!cancelled) setState({ key, device: d, notFound: false, error: null });
      })
      .catch((err) => {
        if (cancelled) return;
        const notFound = err instanceof ApiError && err.status === 404;
        const error = notFound ? null : err instanceof Error ? err.message : "Failed to load device.";
        setState({ key, device: null, notFound, error });
      });
    return () => {
      cancelled = true;
    };
  }, [publicId, tick]);

  const key = `${publicId}#${tick}`;
  const loading = state?.key !== key;
  return {
    device: loading ? null : state?.device ?? null,
    loading,
    notFound: !loading && (state?.notFound ?? false),
    error: loading ? null : state?.error ?? null,
    reload,
  };
}
