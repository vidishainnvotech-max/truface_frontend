"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { AdminEntityWorkspace, type EntityConfig } from "@/components/features/admin/AdminEntityWorkspace";
import { MobilePolicyForm } from "@/components/features/admin/MobilePolicyForm";
import { useAuth } from "@/context/auth-context";
import { authAdmin, pickData, type Row } from "@/lib/api/admin";
import { apiClientsConfig, STATUS_OPTIONS } from "@/config/admin-modules";

/** Companies (PDF #3, #123–127) — the backend company contract, no local-only settings. */
const companiesConfig: EntityConfig = {
  title: "Companies",
  description: "Companies under your tenant (PDF #123–127).",
  endpoint: "/companies",
  fields: [
    { key: "tenant_id", label: "Tenant ID", type: "number", required: true, omitOnUpdate: true },
    { key: "code", label: "Code", required: true },
    { key: "name", label: "Name", required: true },
    { key: "legal_name", label: "Legal Name" },
    { key: "trade_name", label: "Trade Name" },
    { key: "slug", label: "Slug" },
    { key: "email", label: "Email", type: "email" },
    { key: "phone", label: "Phone" },
    { key: "website", label: "Website" },
    { key: "timezone", label: "Timezone", defaultValue: "Asia/Kolkata" },
    { key: "default_currency", label: "Default Currency", defaultValue: "INR" },
    { key: "country_code", label: "Country Code", defaultValue: "IN" },
    { key: "fiscal_year_start_month", label: "Fiscal Year Start Month", type: "number" },
    { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS, defaultValue: "active" },
    { key: "settings", label: "Settings", type: "json" },
    { key: "effective_from", label: "Effective From", type: "date" },
    { key: "effective_to", label: "Effective To", type: "date" },
  ],
  columns: [
    { key: "code", label: "Code" },
    { key: "name", label: "Name" },
    { key: "legal_name", label: "Legal Name" },
    { key: "timezone", label: "Timezone" },
    { key: "status", label: "Status" },
  ],
};

function AdminProfilePanel() {
  const { user } = useAuth();
  const [me, setMe] = React.useState<Row | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    authAdmin
      .me()
      .then((data) => {
        if (!cancelled) setMe(pickData<Row>(data));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const roleCodes = Array.isArray(me?.role_codes) ? (me.role_codes as unknown[]).map(String).join(", ") : "";

  return (
    <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
      <div>
        <h2 className="font-semibold text-primary">Admin Profile</h2>
        <p className="text-sm text-foreground-muted">Signed-in administrator (PDF #4). Passwords and roles are managed under Users &amp; Roles.</p>
      </div>
      <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase tracking-wide text-foreground-muted">Name</dt>
          <dd className="mt-0.5 text-sm font-medium">{String(me?.name ?? user?.name ?? "—")}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-foreground-muted">Email</dt>
          <dd className="mt-0.5 text-sm font-medium">{String(me?.email ?? user?.email ?? "—")}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-foreground-muted">Tenant ID</dt>
          <dd className="mt-0.5 text-sm font-medium">{String(me?.tenant_id ?? user?.tenant_id ?? "—")}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-foreground-muted">Roles</dt>
          <dd className="mt-0.5 text-sm font-medium">{roleCodes || String(user?.role ?? "—")}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-foreground-muted">Super admin</dt>
          <dd className="mt-0.5 text-sm font-medium">{me?.is_super_admin === true ? "Yes" : "No"}</dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button variant="outline" href="/mfa">
          Manage MFA &amp; sessions
        </Button>
        <Button variant="outline" href="/users">
          Manage users &amp; roles
        </Button>
        <Button variant="outline" href="/company-policies">
          Company policies
        </Button>
      </div>
    </section>
  );
}

const TAB_ITEMS = [
  { value: "company", label: "Company" },
  { value: "attendance", label: "Attendance" },
  { value: "api-clients", label: "API Clients" },
  { value: "profile", label: "Admin Profile" },
];

export default function SettingsPage() {
  const [tab, setTab] = React.useState("company");

  return (
    <DashboardLayout
      guarded={false}
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Settings</h1>
          <p className="truncate text-xs text-foreground-muted">Company, mobile attendance policy, API clients and your profile — all backed by the API</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <Tabs items={TAB_ITEMS} value={tab} onChange={setTab} variant="underline" />
      {tab === "company" && <AdminEntityWorkspace config={companiesConfig} embedded />}
      {tab === "attendance" && <MobilePolicyForm />}
      {tab === "api-clients" && <AdminEntityWorkspace config={apiClientsConfig} embedded />}
      {tab === "profile" && <AdminProfilePanel />}
    </DashboardLayout>
  );
}
