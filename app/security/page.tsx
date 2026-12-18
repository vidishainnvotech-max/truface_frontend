"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Tabs } from "@/components/ui/Tabs";
import {
  SecurityHeaderActions,
  SecurityPageTitle,
  SuspiciousActivityTab,
  VerificationIssuesTab,
} from "@/components/features/security";

const TAB_ITEMS = [
  { value: "issues", label: "Verification Issues" },
  { value: "suspicious", label: "Suspicious Activity" },
];

const TAB_META: Record<string, { title: string; subtitle: string }> = {
  issues: {
    title: "Verification Issues",
    subtitle: "Investigate biometrics & credential recognition warnings",
  },
  suspicious: {
    title: "Suspicious Activity",
    subtitle: "Real-time threat assessment & policy violation detection",
  },
};

export default function SecurityPage() {
  const [tab, setTab] = React.useState("issues");
  const meta = TAB_META[tab] ?? TAB_META.issues;

  return (
    <DashboardLayout
      guarded={false}
      header={<SecurityPageTitle title={meta.title} subtitle={meta.subtitle} />}
      headerActions={<SecurityHeaderActions />}
      width="full"
      className="space-y-5 pb-4"
    >
      <Tabs items={TAB_ITEMS} value={tab} onChange={setTab} variant="underline" />
      {tab === "suspicious" ? <SuspiciousActivityTab /> : <VerificationIssuesTab />}
    </DashboardLayout>
  );
}
