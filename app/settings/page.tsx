"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Tabs } from "@/components/ui/Tabs";
import {
  AdminModeButton,
  AdminProfileTab,
  AttendanceSettingsTab,
  CompanySettingsTab,
  NotificationSettingsTab,
  SettingsGlobalSearch,
  SettingsHeaderActions,
  SettingsPageTitle,
  VerificationSettingsTab,
} from "@/components/features/settings";

const TAB_ITEMS = [
  { value: "company", label: "Company" },
  { value: "attendance", label: "Attendance" },
  { value: "verification", label: "Verification" },
  { value: "notifications", label: "Notifications" },
  { value: "profile", label: "Admin Profile" },
];

type HeaderMode = "adminMode" | "date";

const TAB_META: Record<string, { title: string; subtitle: string; header: HeaderMode }> = {
  company: {
    title: "Settings & Preferences",
    subtitle: "Configure smart rules, site variables, and device authentication modes",
    header: "adminMode",
  },
  attendance: {
    title: "Settings & Preferences",
    subtitle: "Configure smart rules, site variables, and device authentication modes",
    header: "adminMode",
  },
  verification: {
    title: "Settings & Preferences",
    subtitle: "Configure smart rules, site variables, and device authentication modes",
    header: "adminMode",
  },
  notifications: {
    title: "Notification Settings",
    subtitle: "Configure smart alerts and triggers for the industrial AI engine",
    header: "date",
  },
  profile: {
    title: "My Profile",
    subtitle: "Manage your personal administrator details, credentials and security parameters",
    header: "date",
  },
};

export default function SettingsPage() {
  const [tab, setTab] = React.useState("company");
  const meta = TAB_META[tab] ?? TAB_META.company;

  return (
    <DashboardLayout
      guarded={false}
      header={<SettingsPageTitle title={meta.title} subtitle={meta.subtitle} />}
      headerActions={meta.header === "adminMode" ? <AdminModeButton /> : <SettingsHeaderActions />}
      width="full"
      className="space-y-5 pb-4"
    >
      <Tabs items={TAB_ITEMS} value={tab} onChange={setTab} variant="underline" />
      <SettingsGlobalSearch />
      {tab === "company" && <CompanySettingsTab />}
      {tab === "attendance" && <AttendanceSettingsTab />}
      {tab === "verification" && <VerificationSettingsTab />}
      {tab === "notifications" && <NotificationSettingsTab />}
      {tab === "profile" && <AdminProfileTab />}
    </DashboardLayout>
  );
}
