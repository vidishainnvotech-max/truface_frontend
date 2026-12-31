"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { employeeSubAdmin, type Row } from "@/lib/api/admin";

function fmtCoord(value: unknown): string {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n.toFixed(5) : "—";
}

/** Live employee locations (PDF #208) — the backend tracks employees, not locations. */
export default function LocationTrackingPage() {
  const params = useParams<{ id: string }>();
  const locationId = params.id ?? "";
  const [rows, setRows] = React.useState<Row[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    employeeSubAdmin.tracking
      .currentLocations({ per_page: 50, page: 1 })
      .then(({ rows: list }) => {
        if (!cancelled) {
          setRows(list);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load current locations.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tick]);

  const locationOf = (row: Row): Row => {
    const loc = row.location;
    return loc && typeof loc === "object" ? (loc as Row) : row;
  };

  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Live Tracking</h1>
          <p className="truncate text-xs text-foreground-muted">Current employee locations (viewing location {locationId})</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
      headerActions={
        <Button variant="outline" size="sm" href={`/locations/${encodeURIComponent(locationId)}`}>
          Location details
        </Button>
      }
    >
      <Card padding="lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-primary">Employees on site now</h2>
          <Button variant="outline" size="sm" onClick={() => setTick((t) => t + 1)}>
            Refresh
          </Button>
        </div>
        {error && <p className="mb-3 text-sm text-danger">{error}</p>}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Latitude</TableHead>
              <TableHead>Longitude</TableHead>
              <TableHead>Event ID</TableHead>
              <TableHead>Recorded</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-foreground-muted">
                  Loading…
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-foreground-muted">
                  No current locations reported.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row, i) => {
                const loc = locationOf(row);
                return (
                  <TableRow key={String(row.employee_public_id ?? i)}>
                    <TableCell className="font-mono text-xs">{String(row.employee_public_id ?? "—")}</TableCell>
                    <TableCell>{fmtCoord(loc.latitude)}</TableCell>
                    <TableCell>{fmtCoord(loc.longitude)}</TableCell>
                    <TableCell className="font-mono text-xs">{String(loc.client_event_id ?? "—")}</TableCell>
                    <TableCell>{String(loc.recorded_at ?? loc.created_at ?? loc.occurred_at ?? "—")}</TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>
    </DashboardLayout>
  );
}
