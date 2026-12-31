"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { EmptyState } from "@/components/common/EmptyState";
import { AdminEntityWorkspace, type EntityConfig } from "@/components/features/admin/AdminEntityWorkspace";
import { useDevice } from "@/lib/api/devices";
import { enc, rowId } from "@/lib/api/admin";
import { deviceEventsConfig } from "@/config/admin-modules";
import type { Device } from "@/types/devices";

function fmt(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
}

function deviceCommandsConfig(deviceId: string): EntityConfig {
  return {
    title: "Commands",
    description: "Remote commands sent to this device (PDF #46–49).",
    endpoint: `/admin/devices/${enc(deviceId)}/commands`,
    fields: [
      { key: "command_type", label: "Command Type", required: true, placeholder: "configure" },
      { key: "idempotency_key", label: "Idempotency Key", placeholder: "Auto-generated UUID when blank" },
      { key: "expires_at", label: "Expires At", type: "date", required: true },
      { key: "priority", label: "Priority", type: "number" },
      { key: "payload_json", label: "Payload (JSON)", type: "json" },
      { key: "configuration_version_id", label: "Configuration Version ID", type: "number" },
      { key: "firmware_package_id", label: "Firmware Package ID", type: "number" },
      { key: "not_before", label: "Not Before", type: "datetime-local" },
      { key: "max_attempts", label: "Max Attempts", type: "number" },
    ],
    columns: [
      { key: "command_type", label: "Type" },
      { key: "status", label: "Status" },
      { key: "requested_by_user_id", label: "Requested By" },
      { key: "approved_by_user_id", label: "Approved By" },
      { key: "expires_at", label: "Expires" },
      { key: "completed_at", label: "Completed" },
    ],
    editable: false,
    deletable: false,
    transformBody: (body, mode) => {
      if (mode === "create" && !body.idempotency_key) {
        body.idempotency_key = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now());
      }
      return body;
    },
    rowActions: [
      {
        label: "Approve",
        confirm: "Approve this device command?",
        path: (row) => `/admin/devices/${enc(deviceId)}/commands/${enc(rowId(row))}/approve`,
      },
      {
        label: "Reject",
        tone: "danger",
        confirm: "Reject this device command?",
        path: (row) => `/admin/devices/${enc(deviceId)}/commands/${enc(rowId(row))}/reject`,
      },
    ],
  };
}

function deviceConfigurationsConfig(deviceId: string): EntityConfig {
  return {
    title: "Configurations",
    description: "Device configuration versions (PDF #174–179).",
    endpoint: `/devices/${enc(deviceId)}/configurations`,
    fields: [
      { key: "configuration", label: "Configuration (JSON)", type: "json", required: true, defaultValue: "[]" },
    ],
    columns: [
      { key: "id", label: "ID" },
      { key: "status", label: "Status" },
      { key: "published_at", label: "Published" },
      { key: "applied_at", label: "Applied" },
      { key: "created_at", label: "Created" },
    ],
    deletable: false,
    rowActions: [
      {
        label: "Publish",
        confirm: "Publish this configuration to the device?",
        path: (row) => `/devices/${enc(deviceId)}/configurations/${enc(rowId(row))}/publish`,
        showIf: (row) => row.status !== "active",
      },
    ],
  };
}

function DeviceOverview({ device }: { device: Device }) {
  const rows: [string, unknown][] = [
    ["Serial / Code", device.serial],
    ["Device Type", device.deviceType],
    ["Model", device.model],
    ["Device Model ID", device.deviceModelId],
    ["Status", device.status],
    ["Connection Status", device.connectionStatus],
    ["IP Address", device.ipAddress],
    ["Location ID", device.location],
    ["Company ID", device.companyId],
    ["Gate ID", device.gateId],
    ["Tenant ID", device.tenantId],
    ["Last Seen / Heartbeat", device.lastSeen],
  ];
  return (
    <Card padding="lg">
      <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs uppercase tracking-wide text-foreground-muted">{label}</dt>
            <dd className="mt-0.5 text-sm font-medium text-foreground">{fmt(value)}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function DeviceDetailContent() {
  const params = useParams<{ id: string }>();
  const deviceId = params.id ?? "";
  const { device, loading, notFound, error, reload } = useDevice(deviceId);
  const [tab, setTab] = React.useState("overview");

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-muted">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
      </div>
    );
  }

  if (notFound || !device) {
    return (
      <DashboardLayout
        guarded={false}
        breadcrumbs={[{ label: "Devices", href: "/devices" }, { label: "Not found" }]}
        header={
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold leading-tight text-foreground">Device</h1>
            <p className="truncate text-xs text-foreground-muted">Device not found</p>
          </div>
        }
        width="full"
        className="space-y-5 pb-4"
      >
        <EmptyState
          title="Device not found"
          description={error ?? `No device exists with ID "${deviceId}". It may have been removed.`}
          action={
            error ? (
              <Button variant="secondary" onClick={reload}>
                Retry
              </Button>
            ) : (
              <Button leftIcon={<ArrowLeft className="h-4 w-4" />} href="/devices">
                Back to Devices
              </Button>
            )
          }
        />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      guarded={false}
      breadcrumbs={[{ label: "Devices", href: "/devices" }, { label: device.name || device.serial }]}
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">{device.name || device.serial}</h1>
          <p className="truncate text-xs text-foreground-muted">
            {device.serial} · {device.deviceType}
          </p>
        </div>
      }
      headerActions={
        <Button size="sm" leftIcon={<Pencil className="h-4 w-4" />} href={`/devices/${encodeURIComponent(device.id)}/edit`}>
          Edit device
        </Button>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <Tabs
        items={[
          { value: "overview", label: "Overview" },
          { value: "commands", label: "Commands" },
          { value: "configurations", label: "Configurations" },
          { value: "events", label: "Events" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "overview" && <DeviceOverview device={device} />}
      {tab === "commands" && <AdminEntityWorkspace key={deviceId} config={deviceCommandsConfig(deviceId)} embedded />}
      {tab === "configurations" && <AdminEntityWorkspace key={deviceId} config={deviceConfigurationsConfig(deviceId)} embedded />}
      {tab === "events" && (
        <AdminEntityWorkspace
          key={deviceId}
          config={{ ...deviceEventsConfig, title: "Device Events" }}
          embedded
          extraQuery={{ device_public_id: deviceId }}
        />
      )}
    </DashboardLayout>
  );
}

export default function DeviceDetailPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface-muted">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
        </div>
      }
    >
      <DeviceDetailContent />
    </React.Suspense>
  );
}
