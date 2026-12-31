"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { deleteLocation, getLocation } from "@/lib/api/locations";
import { ApiError } from "@/lib/api/errors";
import type { OrgRow } from "@/types/organization";

function fmt(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export default function LocationDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id ?? "";
  const router = useRouter();
  const toast = useToast();
  const [location, setLocation] = React.useState<OrgRow | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [notFound, setNotFound] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getLocation(id)
      .then((row) => {
        if (!cancelled) setLocation(row);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
        else setError(err instanceof Error ? err.message : "Failed to load location.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteLocation(id);
      toast.success("Location deleted successfully.");
      router.push("/locations");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
      setDeleting(false);
    }
  };

  const name = location ? String(location.name ?? location.code ?? "Location") : "Location";

  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">{loading ? "Location" : name}</h1>
          <p className="truncate text-xs text-foreground-muted">{location ? String(location.code ?? "") : id}</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
      headerActions={
        <div className="flex gap-2">
          <Button variant="outline" size="sm" href={`/locations/${encodeURIComponent(id)}/tracking`}>
            Live tracking
          </Button>
          <Button variant="outline" size="sm" href="/locations">
            Edit in list
          </Button>
          <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)} disabled={!location}>
            Delete
          </Button>
        </div>
      }
    >
      {loading && <p className="text-sm text-foreground-muted">Loading location…</p>}
      {notFound && <p className="text-sm text-danger">Location not found.</p>}
      {error && <p className="text-sm text-danger">{error}</p>}
      {location && !loading && (
        <Card padding="lg">
          <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {(
              [
                ["Code", location.code],
                ["Kind", location.location_kind],
                ["Status", location.status],
                ["Timezone", location.timezone],
                ["City", location.city],
                ["State", location.state_code],
                ["Country", location.country_code],
                ["Postal Code", location.postal_code],
                ["Address Line 1", location.address_line_1],
                ["Address Line 2", location.address_line_2],
                ["Latitude", location.latitude],
                ["Longitude", location.longitude],
                ["Geofence Radius (m)", location.default_geofence_radius_m],
                ["Attendance Enabled", location.attendance_enabled],
                ["Access Control Enabled", location.access_control_enabled],
                ["Reference ID", location.reference_id],
                ["Effective From", location.effective_from],
                ["Effective To", location.effective_to],
                ["Created At", location.created_at],
                ["Updated At", location.updated_at],
              ] as [string, unknown][]
            ).map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs uppercase tracking-wide text-foreground-muted">{label}</dt>
                <dd className="mt-0.5 text-sm font-medium text-foreground">{fmt(value)}</dd>
              </div>
            ))}
          </dl>
          {location.settings !== undefined && location.settings !== null && (
            <div className="mt-4">
              <p className="mb-1 text-xs uppercase tracking-wide text-foreground-muted">Settings</p>
              <pre className="max-h-48 overflow-auto rounded-md bg-surface-muted p-3 text-xs">{fmt(location.settings)}</pre>
            </div>
          )}
        </Card>
      )}
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => void handleDelete()}
        loading={deleting}
        tone="danger"
        title={`Delete ${name}?`}
        description="This location and its configuration will be removed."
        confirmLabel="Delete location"
      />
    </DashboardLayout>
  );
}
