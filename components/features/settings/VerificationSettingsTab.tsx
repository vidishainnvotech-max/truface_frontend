"use client";

import * as React from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { SettingsFormActions } from "./settings-page-chrome";
import { authLevels, defaultVerificationSettings } from "@/config/settings-options";
import type { AuthLevelId, VerificationSettingsValues } from "@/types/settings";

function LevelStatusBadge({ enabled }: { enabled: boolean }) {
  return (
    <Badge tone={enabled ? "success" : "neutral"} variant="outline">
      {enabled ? "Active" : "Inactive"}
    </Badge>
  );
}

export function VerificationSettingsTab() {
  const toast = useToast();
  const [values, setValues] = React.useState<VerificationSettingsValues>(defaultVerificationSettings);

  const toggleLevel = (id: AuthLevelId) =>
    setValues((prev) => ({
      ...prev,
      enabledLevels: { ...prev.enabledLevels, [id]: !prev.enabledLevels[id] },
    }));

  return (
    <div className="space-y-4">
      <Card>
        <h3 className="mb-1 text-base font-semibold text-foreground">Device Authenticator Matrix</h3>
        <div className="divide-y divide-border">
          {authLevels.map((level) => {
            const enabled = values.enabledLevels[level.id];
            const isExpanded = level.id === "level-3";

            if (isExpanded) {
              return (
                <div key={level.id} className="py-3.5">
                  <div className="flex gap-4 rounded-xl border-2 border-secondary bg-info-bg/50 p-4">
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-[13px] font-semibold text-foreground">{level.title}</h4>
                        <LevelStatusBadge enabled={enabled} />
                      </div>
                      <p className="text-xs text-foreground-muted">{level.description}</p>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-medium text-foreground-secondary">
                          Min Confidence Match Threshold
                        </span>
                        <span className="text-xs font-bold text-secondary">{values.minConfidence}%</span>
                      </div>
                      <input
                        type="range"
                        min={50}
                        max={99}
                        value={values.minConfidence}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, minConfidence: Number(e.target.value) }))
                        }
                        aria-label="Min Confidence Match Threshold"
                        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-border accent-secondary"
                      />
                      <div className="flex items-center justify-end">
                        <Badge tone="info" variant="outline">
                          Liveness Guard
                        </Badge>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center">
                      <Switch checked={enabled} onChange={() => toggleLevel(level.id)} />
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div key={level.id} className="flex items-start gap-4 py-3.5">
                <div className="min-w-0 flex-1">
                  <h4 className="text-[13px] font-semibold text-foreground">{level.title}</h4>
                  <p className="mt-0.5 text-xs text-foreground-muted">{level.description}</p>
                </div>
                <LevelStatusBadge enabled={enabled} />
                <Switch checked={enabled} onChange={() => toggleLevel(level.id)} />
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <h3 className="mb-1 text-base font-semibold text-foreground">Anti-Spoofing &amp; Spoof Protection</h3>
        <div className="divide-y divide-border">
          <div className="flex items-center gap-4 py-3.5">
            <div className="min-w-0 flex-1">
              <h4 className="text-[13px] font-semibold text-foreground">Fake GPS Detection</h4>
              <p className="mt-0.5 text-xs text-foreground-muted">
                Block remote check-ins attempting spoofed location.
              </p>
            </div>
            <Switch
              checked={values.fakeGpsDetection}
              onChange={(v) => setValues((prev) => ({ ...prev, fakeGpsDetection: v }))}
            />
          </div>
          <div className="flex items-center gap-4 py-3.5">
            <div className="min-w-0 flex-1">
              <h4 className="text-[13px] font-semibold text-foreground">Abnormal Pattern Audits</h4>
              <p className="mt-0.5 text-xs text-foreground-muted">
                Trigger administrator alerts on multiple rapid scan failures.
              </p>
            </div>
            <Switch
              checked={values.abnormalPatternAudits}
              onChange={(v) => setValues((prev) => ({ ...prev, abnormalPatternAudits: v }))}
            />
          </div>
        </div>
      </Card>

      <SettingsFormActions>
        <Button onClick={() => toast.success("Verification settings saved")}>Save Changes</Button>
      </SettingsFormActions>
    </div>
  );
}
