"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { pickRows, rolesAdmin, type Row } from "@/lib/api/admin";
import { permissionsConfig, rolesConfig, usersConfig } from "@/config/admin-modules";

function RolePermissionsPanel() {
  const toast = useToast();
  const [roleId, setRoleId] = React.useState("");
  const [permissionId, setPermissionId] = React.useState("");
  const [rows, setRows] = React.useState<Row[]>([]);
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async (id: string) => {
    if (!id.trim()) return;
    setBusy(true);
    try {
      const body = await rolesAdmin.permissions.list(id.trim());
      setRows(pickRows(body));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load role permissions.");
      setRows([]);
    } finally {
      setBusy(false);
    }
  }, [toast]);

  const assign = async () => {
    const role = Number(roleId);
    const permission = Number(permissionId);
    if (!role || !permission) {
      toast.error("Role ID and Permission ID are required.");
      return;
    }
    setBusy(true);
    try {
      await rolesAdmin.permissions.assign({ role_id: role, permission_id: permission });
      toast.success("Permission assigned to role.");
      await load(roleId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Assign failed.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (permission: Row) => {
    const pid = String(permission.id ?? permission.permission_id ?? "");
    if (!pid) return;
    setBusy(true);
    try {
      await rolesAdmin.permissions.remove(roleId.trim(), pid);
      toast.success("Permission removed from role.");
      await load(roleId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Remove failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
      <div>
        <h2 className="font-semibold text-primary">Role Permissions</h2>
        <p className="text-sm text-foreground-muted">Assign or remove permissions for a role (PDF #365, #372–373).</p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Role ID</span>
          <Input type="number" value={roleId} onChange={(e) => setRoleId(e.target.value)} placeholder="1" className="w-36" />
        </label>
        <Button variant="outline" onClick={() => void load(roleId)} loading={busy}>
          Load permissions
        </Button>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Permission ID</span>
          <Input type="number" value={permissionId} onChange={(e) => setPermissionId(e.target.value)} placeholder="1" className="w-36" />
        </label>
        <Button onClick={() => void assign()} loading={busy}>
          Assign
        </Button>
      </div>
      {rows.length > 0 && (
        <ul className="divide-y divide-border rounded-md border border-border">
          {rows.map((row, i) => (
            <li key={String(row.id ?? i)} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <span>
                <span className="font-medium">{String(row.code ?? "—")}</span>{" "}
                <span className="text-foreground-muted">{String(row.name ?? "")}</span>
              </span>
              <Button variant="ghost" size="sm" onClick={() => void remove(row)} loading={busy}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function UsersPage() {
  const [tab, setTab] = React.useState("users");
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Users &amp; Roles</h1>
          <p className="truncate text-xs text-foreground-muted">Users, roles and permissions (PDF #343–388)</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <Tabs
        items={[
          { value: "users", label: "Users" },
          { value: "roles", label: "Roles" },
          { value: "permissions", label: "Permissions" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "users" && <AdminEntityWorkspace config={usersConfig} embedded />}
      {tab === "roles" && (
        <div className="space-y-5">
          <AdminEntityWorkspace config={rolesConfig} embedded />
          <RolePermissionsPanel />
        </div>
      )}
      {tab === "permissions" && <AdminEntityWorkspace config={permissionsConfig} embedded />}
    </DashboardLayout>
  );
}
