"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { listDevices } from "@/lib/api/devices";
import { deviceEventsAdmin } from "@/lib/api/admin";
import type { Device } from "@/types/devices";
import type { Row } from "@/lib/api/admin";

function fmt(value: string | undefined): string {
  return value && value.trim() ? value : "—";
}

/**
 * Sync health from real device data: connection status + last heartbeat per
 * device (PDF #168) and the most recent device events (#160).
 */
export default function SyncStatusPage() {
  const [devices, setDevices] = React.useState<Device[]>([]);
  const [events, setEvents] = React.useState<Row[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      listDevices().catch((err) => {
        throw err;
      }),
      deviceEventsAdmin.list({ per_page: 10, page: 1 }).catch(() => ({ rows: [] as Row[] })),
    ])
      .then(([deviceResult, eventResult]) => {
        if (cancelled) return;
        setDevices(deviceResult);
        setEvents(eventResult.rows);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load sync status.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tick]);

  const online = devices.filter((d) => d.connectionStatus === "online" || d.status === "online" || d.status === "active").length;

  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Sync Status</h1>
          <p className="truncate text-xs text-foreground-muted">Device heartbeat and recent event health</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
      headerActions={
        <Button variant="outline" size="sm" onClick={() => setTick((t) => t + 1)}>
          Refresh
        </Button>
      }
    >
      {error && (
        <div className="rounded-lg border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger">{error}</div>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card padding="md">
          <p className="text-xs text-foreground-muted">Devices reporting</p>
          <p className="mt-1 text-2xl font-semibold">{loading ? "—" : devices.length}</p>
        </Card>
        <Card padding="md">
          <p className="text-xs text-foreground-muted">Online / active</p>
          <p className="mt-1 text-2xl font-semibold">{loading ? "—" : online}</p>
        </Card>
        <Card padding="md">
          <p className="text-xs text-foreground-muted">Recent events loaded</p>
          <p className="mt-1 text-2xl font-semibold">{loading ? "—" : events.length}</p>
        </Card>
      </div>

      <Card padding="lg">
        <h2 className="mb-3 text-base font-semibold text-primary">Devices</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Device</TableHead>
              <TableHead>Connection</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last heartbeat / seen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-foreground-muted">Loading…</TableCell>
              </TableRow>
            ) : devices.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-foreground-muted">No devices found.</TableCell>
              </TableRow>
            ) : (
              devices.map((device) => (
                <TableRow key={device.id}>
                  <TableCell>
                    <span className="font-medium">{device.name || device.serial}</span>{" "}
                    <span className="text-foreground-muted">{device.serial}</span>
                  </TableCell>
                  <TableCell>{fmt(device.connectionStatus)}</TableCell>
                  <TableCell>{fmt(device.status)}</TableCell>
                  <TableCell>{fmt(device.lastSeen)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <Card padding="lg">
        <h2 className="mb-3 text-base font-semibold text-primary">Recent device events</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Device</TableHead>
              <TableHead>Event</TableHead>
              <TableHead>Severity</TableHead>
              <TableHead>Occurred</TableHead>
              <TableHead>Received</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-foreground-muted">Loading…</TableCell>
              </TableRow>
            ) : events.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-foreground-muted">No recent events.</TableCell>
              </TableRow>
            ) : (
              events.map((event, i) => (
                <TableRow key={String(event.public_id ?? i)}>
                  <TableCell className="font-mono text-xs">{String(event.device_public_id ?? "—")}</TableCell>
                  <TableCell>{String(event.event_type ?? "—")}</TableCell>
                  <TableCell>{String(event.severity ?? "—")}</TableCell>
                  <TableCell>{String(event.occurred_at ?? "—")}</TableCell>
                  <TableCell>{String(event.received_at ?? "—")}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </DashboardLayout>
  );
}
