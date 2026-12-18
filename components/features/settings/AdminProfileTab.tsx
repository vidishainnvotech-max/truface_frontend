"use client";

import * as React from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { Avatar } from "@/components/ui/Avatar";
import { useToast } from "@/components/ui/Toast";
import { SettingsField } from "./settings-page-chrome";
import { defaultAdminProfileValues, hqOptions } from "@/config/settings-options";
import type { AdminProfileValues } from "@/types/settings";

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <span className="text-sm text-foreground-muted">{label}</span>
      <span className="text-sm font-medium text-foreground">{children}</span>
    </div>
  );
}

export function AdminProfileTab() {
  const toast = useToast();
  const [values, setValues] = React.useState<AdminProfileValues>(defaultAdminProfileValues);

  const set = <K extends keyof AdminProfileValues>(key: K, value: AdminProfileValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  const discard = () => {
    setValues(defaultAdminProfileValues);
    toast.info("Profile changes discarded");
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
      <div className="space-y-4">
        <Card>
          <div className="flex flex-col items-center text-center">
            <Avatar name={values.fullName} size="xl" status="online" />
            <h3 className="mt-3 text-base font-bold text-foreground">{values.fullName}</h3>
            <p className="text-sm text-foreground-muted">{values.email}</p>
          </div>
          <div className="mt-3 divide-y divide-border border-t border-border">
            <DetailRow label="System Role">
              <Badge tone="primary" variant="soft">
                Super Admin
              </Badge>
            </DetailRow>
            <DetailRow label="Member Since">Jan 2023</DetailRow>
            <DetailRow label="Status">
              <Badge tone="success" variant="text">
                Active
              </Badge>
            </DetailRow>
          </div>
        </Card>

        <Card>
          <h3 className="text-sm font-semibold text-foreground">Log Out Session</h3>
          <p className="mt-1 text-xs text-foreground-muted">
            Instantly end all administrator dashboards on this and other connected devices
          </p>
          <Button
            variant="outline"
            className="mt-3 w-full border-danger text-danger hover:bg-danger hover:text-white"
            onClick={() => toast.info("All administrator sessions logged out")}
          >
            Log Out {values.fullName}
          </Button>
        </Card>
      </div>

      <div className="space-y-4">
        <Card>
          <h3 className="mb-4 text-base font-semibold text-foreground">Edit Profile Details</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <SettingsField label="Full Name" required>
              <Input
                value={values.fullName}
                onChange={(e) => set("fullName", e.target.value)}
                aria-label="Full Name"
              />
            </SettingsField>
            <SettingsField label="Email Address" required>
              <Input
                type="email"
                value={values.email}
                onChange={(e) => set("email", e.target.value)}
                aria-label="Email Address"
              />
            </SettingsField>
            <SettingsField label="Phone Number" required>
              <Input
                type="tel"
                value={values.phone}
                onChange={(e) => set("phone", e.target.value)}
                aria-label="Phone Number"
              />
            </SettingsField>
            <SettingsField label="Assigned Location HQ">
              <Select
                options={hqOptions}
                value={values.assignedHq}
                onChange={(v) => set("assignedHq", v)}
                aria-label="Assigned Location HQ"
              />
            </SettingsField>
          </div>
        </Card>

        <Card>
          <h3 className="mb-4 text-base font-semibold text-foreground">Security &amp; Password</h3>
          <div className="space-y-4">
            <SettingsField label="Current Password">
              <Input
                type="password"
                value={values.currentPassword}
                onChange={(e) => set("currentPassword", e.target.value)}
                aria-label="Current Password"
              />
            </SettingsField>
            <div className="grid gap-4 sm:grid-cols-2">
              <SettingsField label="New Password">
                <Input
                  type="password"
                  placeholder="At least 8 chars"
                  value={values.newPassword}
                  onChange={(e) => set("newPassword", e.target.value)}
                  aria-label="New Password"
                />
              </SettingsField>
              <SettingsField label="Confirm New Password">
                <Input
                  type="password"
                  placeholder="Repeat password"
                  value={values.confirmPassword}
                  onChange={(e) => set("confirmPassword", e.target.value)}
                  aria-label="Confirm New Password"
                />
              </SettingsField>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Two-Factor Authentication (2FA)
                </p>
                <p className="text-xs text-foreground-muted">
                  Secure your account with multi-factor mobile push codes
                </p>
              </div>
              <Switch
                tone="success"
                checked={values.twoFactor}
                onChange={(v) => set("twoFactor", v)}
              />
            </div>
          </div>
        </Card>

        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" onClick={discard}>
            Discard Changes
          </Button>
          <Button
            onClick={() => {
              if (values.newPassword && values.newPassword !== values.confirmPassword) {
                toast.error("New password and confirmation do not match.");
                return;
              }
              toast.success("Profile changes saved");
            }}
          >
            Save Profile Changes
          </Button>
        </div>
      </div>
    </div>
  );
}
