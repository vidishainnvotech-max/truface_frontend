"use client";

import * as React from "react";
import { BarChart3, CalendarCheck, RefreshCw, ShieldAlert } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { SettingsField } from "./settings-page-chrome";
import { defaultNotificationTabValues, notificationAlertGroups } from "@/config/settings-options";
import type { AlertId, AlertGroupDef, NotificationTabValues } from "@/types/settings";
import { cn } from "@/lib/utils";

const GROUP_ICONS: Record<string, { icon: LucideIcon; className: string }> = {
  attendance: { icon: CalendarCheck, className: "bg-secondary/10 text-secondary" },
  security: { icon: ShieldAlert, className: "bg-danger/10 text-danger" },
  sync: { icon: RefreshCw, className: "bg-warning/10 text-warning" },
  reports: { icon: BarChart3, className: "bg-success/10 text-success" },
};

function AlertCard({
  group,
  alerts,
  onToggle,
}: {
  group: AlertGroupDef;
  alerts: Record<AlertId, boolean>;
  onToggle: (id: AlertId, value: boolean) => void;
}) {
  const meta = GROUP_ICONS[group.id];
  const Icon = meta?.icon;

  return (
    <Card>
      <div className="mb-1 flex items-center gap-2.5">
        {Icon && (
          <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", meta.className)}>
            <Icon className="h-4 w-4" aria-hidden />
          </span>
        )}
        <h3 className="text-base font-semibold text-foreground">{group.title}</h3>
      </div>
      <div className="divide-y divide-border">
        {group.alerts.map((alert) => (
          <div key={alert.id} className="flex items-center gap-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-foreground">{alert.label}</p>
              <p className="mt-0.5 text-xs text-foreground-muted">{alert.description}</p>
            </div>
            <Switch
              tone="success"
              checked={alerts[alert.id]}
              onChange={(v) => onToggle(alert.id, v)}
            />
          </div>
        ))}
      </div>
    </Card>
  );
}

export function NotificationSettingsTab() {
  const toast = useToast();
  const [values, setValues] = React.useState<NotificationTabValues>(defaultNotificationTabValues);

  const toggleAlert = (id: AlertId, value: boolean) =>
    setValues((prev) => ({ ...prev, alerts: { ...prev.alerts, [id]: value } }));

  const [attendance, security, sync, reports] = notificationAlertGroups;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        <AlertCard group={attendance} alerts={values.alerts} onToggle={toggleAlert} />
        <AlertCard group={security} alerts={values.alerts} onToggle={toggleAlert} />
        <AlertCard group={sync} alerts={values.alerts} onToggle={toggleAlert} />
      </div>

      <div className="space-y-4">
        <AlertCard group={reports} alerts={values.alerts} onToggle={toggleAlert} />

        <Card>
          <h3 className="mb-4 text-base font-semibold text-foreground">Destination &amp; Actions</h3>
          <SettingsField label="Email Recipients">
            <Input
              type="email"
              value={values.emailRecipients}
              onChange={(e) => setValues((prev) => ({ ...prev, emailRecipients: e.target.value }))}
              aria-label="Email Recipients"
            />
          </SettingsField>
          <div className="mt-4 space-y-2">
            <Button className="w-full" onClick={() => toast.success("Notification settings saved")}>
              Save Settings
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                setValues(defaultNotificationTabValues);
                toast.info("Notification defaults restored");
              }}
            >
              Reset Defaults
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
