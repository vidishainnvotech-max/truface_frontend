"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { Card } from "@/components/ui/Card";
import { deviceCredentialsAdmin, deviceEventsAdmin } from "@/lib/api/admin";
import { deviceCredentialsConfig, deviceEventsConfig } from "@/config/admin-modules";

function SecurityStats() {
  const [stats, setStats] = React.useState<{ events: number; critical: number; credentials: number } | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    Promise.all([
      deviceEventsAdmin.list({ per_page: 1, page: 1 }).catch(() => null),
      deviceEventsAdmin.list({ severity: "critical", per_page: 1, page: 1 }).catch(() => null),
      deviceCredentialsAdmin.list({ per_page: 1, page: 1 }).catch(() => null),
    ]).then(([events, critical, credentials]) => {
      if (cancelled) return;
      setStats({
        events: events?.total ?? 0,
        critical: critical?.total ?? 0,
        credentials: credentials?.total ?? 0,
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const cards = [
    { label: "Device events", value: stats?.events },
    { label: "Critical events", value: stats?.critical },
    { label: "Device credentials", value: stats?.credentials },
  ];
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {cards.map((card) => (
        <Card key={card.label} padding="md">
          <p className="text-xs text-foreground-muted">{card.label}</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{card.value === undefined || card.value === null ? "—" : card.value}</p>
        </Card>
      ))}
    </div>
  );
}

/** Security console backed by device events + credentials (PDF #154–161). */
export default function SecurityPage() {
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Security</h1>
          <p className="truncate text-xs text-foreground-muted">Device alerts and issued credentials</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <SecurityStats />
      <AdminEntityWorkspace config={deviceEventsConfig} embedded />
      <AdminEntityWorkspace config={deviceCredentialsConfig} embedded />
    </DashboardLayout>
  );
}
