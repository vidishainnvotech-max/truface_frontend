"use client";

import * as React from "react";
import { UploadCloud } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import { SettingsField, SettingsFormActions } from "./settings-page-chrome";
import { companyTimezoneOptions, defaultCompanySettings } from "@/config/settings-options";
import type { CompanySettingsValues } from "@/types/settings";

export function CompanySettingsTab() {
  const toast = useToast();
  const [values, setValues] = React.useState<CompanySettingsValues>(defaultCompanySettings);
  const [logoName, setLogoName] = React.useState<string | null>(null);

  const set = <K extends keyof CompanySettingsValues>(key: K, value: CompanySettingsValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  return (
    <Card>
      <h3 className="mb-4 text-base font-semibold text-foreground">Company Identity &amp; Location</h3>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_13rem]">
        <div className="space-y-4">
          <SettingsField label="Company Name">
            <Input
              value={values.companyName}
              onChange={(e) => set("companyName", e.target.value)}
              aria-label="Company Name"
            />
          </SettingsField>

          <SettingsField label="Primary Industry">
            <Input
              value={values.primaryIndustry}
              onChange={(e) => set("primaryIndustry", e.target.value)}
              aria-label="Primary Industry"
            />
          </SettingsField>

          <div className="grid gap-4 sm:grid-cols-2">
            <SettingsField label="Contact Email">
              <Input
                type="email"
                value={values.contactEmail}
                onChange={(e) => set("contactEmail", e.target.value)}
                aria-label="Contact Email"
              />
            </SettingsField>
            <SettingsField label="Phone">
              <Input
                type="tel"
                value={values.phone}
                onChange={(e) => set("phone", e.target.value)}
                aria-label="Phone"
              />
            </SettingsField>
          </div>

          <SettingsField label="Headquarters Address">
            <Input
              value={values.headquarters}
              onChange={(e) => set("headquarters", e.target.value)}
              aria-label="Headquarters Address"
            />
          </SettingsField>

          <div className="grid gap-4 sm:grid-cols-3">
            <SettingsField label="Timezone">
              <Select
                options={companyTimezoneOptions}
                value={values.timezone}
                onChange={(v) => set("timezone", v)}
                aria-label="Timezone"
              />
            </SettingsField>
            <SettingsField label="Shift Operations Start">
              <Input
                value={values.shiftOpsStart}
                onChange={(e) => set("shiftOpsStart", e.target.value)}
                aria-label="Shift Operations Start"
              />
            </SettingsField>
            <SettingsField label="Shift Operations End">
              <Input
                value={values.shiftOpsEnd}
                onChange={(e) => set("shiftOpsEnd", e.target.value)}
                aria-label="Shift Operations End"
              />
            </SettingsField>
          </div>
        </div>

        <div className="lg:self-start">
          <span className="mb-1.5 block text-xs font-medium text-foreground-muted">Company Logo</span>
          <label className="flex h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border-strong bg-surface-muted px-3 text-center transition-colors hover:border-secondary">
            <UploadCloud className="h-5 w-5 text-foreground-muted" aria-hidden />
            <span className="truncate text-xs text-foreground-muted">
              {logoName ?? "Upload new logo (PNG, JPG)"}
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setLogoName(file.name);
                  toast.success("Company logo updated");
                }
              }}
            />
          </label>
        </div>
      </div>

      <div className="mt-5">
        <SettingsFormActions>
          <Button onClick={() => toast.success("Company settings saved")}>Save Changes</Button>
        </SettingsFormActions>
      </div>
    </Card>
  );
}
