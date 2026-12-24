"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  DevicesListTable,
  DevicesPageTitle,
  DevicesHeaderActions,
  DevicesGlobalSearch,
} from "@/components/features/devices";
import { listDevices, deleteDevice } from "@/lib/api/devices";
import { listLocations } from "@/lib/api/locations";
import { deviceToListItem } from "@/lib/api/mappers";
import { useToast } from "@/components/ui/Toast";
import type { DeviceListItem } from "@/types/devices";

export default function DevicesPage() {
  const toast = useToast();
  const [devices, setDevices] = React.useState<DeviceListItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rows = await listDevices();
        // Enrich location labels: location ids → "CODE · Name" per tenant.
        const tenantKeys = [...new Set(rows.map((d) => d.tenantId).filter(Boolean))];
        const labels = new Map<string, string>();
        await Promise.all(
          tenantKeys.map(async (tid) => {
            try {
              const locs = /^\d+$/.test(tid)
                ? await listLocations("", Number(tid))
                : await listLocations(tid, null);
              for (const loc of locs) {
                const label = loc.code ? `${String(loc.code)} · ${String(loc.name ?? "")}` : String(loc.name ?? "");
                if (loc.public_id) labels.set(String(loc.public_id), label);
                if (loc.id !== null && loc.id !== undefined) labels.set(String(loc.id), label);
              }
            } catch {
              // Fall back to the raw id label for this tenant's devices.
            }
          })
        );
        if (!cancelled) {
          setDevices(rows.map((d) => deviceToListItem(d, labels.get(d.location))));
          setError(null);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load devices.");
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tick]);

  const retry = () => {
    setLoading(true);
    setError(null);
    setTick((t) => t + 1);
    toast.info("Retrying…");
  };

  const handleDelete = async (device: DeviceListItem) => {
    try {
      await deleteDevice(device.id);
      setDevices((prev) => prev.filter((d) => d.id !== device.id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete device.");
      throw err;
    }
  };

  return (
    <DashboardLayout
      guarded={false}
      header={
        <DevicesPageTitle
          title="Connected Devices"
          subtitle="Manage and monitor physical authentication nodes across your manufacturing plants"
        />
      }
      headerActions={<DevicesHeaderActions />}
      width="full"
      className="space-y-5 pb-4"
    >
      <DevicesGlobalSearch />
      {error && (
        <div className="flex items-center justify-between rounded-lg border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger">
          <span>{error}</span>
          <button
            type="button"
            onClick={retry}
            className="font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}
      <DevicesListTable devices={devices} loading={loading} onDelete={handleDelete} />
    </DashboardLayout>
  );
}
