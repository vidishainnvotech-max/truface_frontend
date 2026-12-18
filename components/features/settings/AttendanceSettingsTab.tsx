"use client";

import * as React from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { SettingsField, SettingsFormActions } from "./settings-page-chrome";
import { defaultAttendanceSettings } from "@/config/settings-options";
import type { AttendanceSettingsValues } from "@/types/settings";

export function AttendanceSettingsTab() {
  const toast = useToast();
  const [values, setValues] = React.useState<AttendanceSettingsValues>(defaultAttendanceSettings);

  const set = <K extends keyof AttendanceSettingsValues>(key: K, value: AttendanceSettingsValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="space-y-4">
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="mb-4 text-base font-semibold text-foreground">Authorized Attendance Modes</h3>
          <div className="space-y-4">
            <Switch
              labelPosition="left"
              label="Factory Mode"
              description="Enable attendance via terminal devices installed at secure gates."
              checked={values.factoryMode}
              onChange={(v) => set("factoryMode", v)}
            />
            <Switch
              labelPosition="left"
              label="Field Mode"
              description="Allow mobile-app clock-in for remote site supervisors."
              checked={values.fieldMode}
              onChange={(v) => set("fieldMode", v)}
            />
          </div>
        </Card>

        <Card>
          <h3 className="mb-4 text-base font-semibold text-foreground">Duplicate Prevention</h3>
          <SettingsField label="Prevent duplicate entries within" className="max-w-56">
            <Input
              value={values.duplicateWindow}
              onChange={(e) => set("duplicateWindow", e.target.value)}
              aria-label="Prevent duplicate entries within"
            />
          </SettingsField>
        </Card>

        <Card>
          <h3 className="mb-4 text-base font-semibold text-foreground">Default Working Hours</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <SettingsField label="Default Shift Start">
              <Input
                value={values.defaultShiftStart}
                onChange={(e) => set("defaultShiftStart", e.target.value)}
                aria-label="Default Shift Start"
              />
            </SettingsField>
            <SettingsField label="Default Shift End">
              <Input
                value={values.defaultShiftEnd}
                onChange={(e) => set("defaultShiftEnd", e.target.value)}
                aria-label="Default Shift End"
              />
            </SettingsField>
          </div>
          <div className="mt-4">
            <SettingsField label="Allowed Grace Period" className="max-w-56">
              <Input
                value={values.gracePeriod}
                onChange={(e) => set("gracePeriod", e.target.value)}
                aria-label="Allowed Grace Period"
              />
            </SettingsField>
          </div>
        </Card>

        <Card>
          <h3 className="mb-4 text-base font-semibold text-foreground">Local Storage &amp; Cache</h3>
          <SettingsField label="Max Offline Storage Duration" className="max-w-56">
            <Input
              value={values.maxOfflineStorage}
              onChange={(e) => set("maxOfflineStorage", e.target.value)}
              aria-label="Max Offline Storage Duration"
            />
          </SettingsField>
          <div className="mt-4">
            <Switch
              labelPosition="left"
              label="Auto-sync on Reconnect"
              description="Force device data upload once active backhaul link is detected."
              checked={values.autoSyncOnReconnect}
              onChange={(v) => set("autoSyncOnReconnect", v)}
            />
          </div>
        </Card>
      </div>

      <SettingsFormActions>
        <Button onClick={() => toast.success("Attendance settings saved")}>Save Changes</Button>
      </SettingsFormActions>
    </div>
  );
}
