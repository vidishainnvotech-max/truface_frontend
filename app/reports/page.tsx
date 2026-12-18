"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Tabs } from "@/components/ui/Tabs";
import {
  DailyReportTab,
  EmployeeReportTab,
  LocationReportTab,
  MonthlyReportTab,
  ReportsHeaderActions,
  ReportsPageTitle,
} from "@/components/features/reports";

const TAB_ITEMS = [
  { value: "daily", label: "Daily Report" },
  { value: "monthly", label: "Monthly Report" },
  { value: "employee", label: "Employee Report" },
  { value: "location", label: "Location Report" },
];

const TAB_META: Record<string, { title: string; subtitle: string; dateLabel: string }> = {
  daily: {
    title: "Daily Report",
    subtitle: "Industrial line attendance monitoring and audit records",
    dateLabel: "Oct 24, 2024",
  },
  monthly: {
    title: "Monthly Report",
    subtitle: "Aggregated monthly metrics and factory node sync trends",
    dateLabel: "October 2024",
  },
  employee: {
    title: "Individual Employee Report",
    subtitle: "Deep dive into individual and monthly timeline behavior",
    dateLabel: "Today: 24 Oct, 2024",
  },
  location: {
    title: "Location Performance Report",
    subtitle: "Analysis of connected geographical hubs & hardware node health",
    dateLabel: "Today: 24 Oct, 2024",
  },
};

export default function ReportsPage() {
  const [tab, setTab] = React.useState("daily");
  const meta = TAB_META[tab] ?? TAB_META.daily;

  return (
    <DashboardLayout
      guarded={false}
      header={<ReportsPageTitle title={meta.title} subtitle={meta.subtitle} />}
      headerActions={<ReportsHeaderActions dateLabel={meta.dateLabel} />}
      width="full"
      className="space-y-5 pb-4"
    >
      <Tabs items={TAB_ITEMS} value={tab} onChange={setTab} variant="underline" />
      {tab === "monthly" && <MonthlyReportTab />}
      {tab === "employee" && <EmployeeReportTab />}
      {tab === "location" && <LocationReportTab />}
      {tab === "daily" && <DailyReportTab />}
    </DashboardLayout>
  );
}
