"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Briefcase,
  CalendarDays,
  ChevronDown,
  Clock,
  CreditCard,
  Fingerprint,
  LayoutGrid,
  MapPin,
  MonitorOff,
  Plus,
  ScanFace,
  Search,
  ShieldAlert,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button, IconButton } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { StatCard, StatGrid } from "@/components/common/StatCard";
import { DonutChart } from "@/components/charts";
import {
  QuickAddEmployeeModal,
  QuickAddLocationModal,
  QuickGenerateReportModal,
} from "@/components/features/dashboard";
import { cn } from "@/lib/utils";
import { listEmployees } from "@/lib/api/employees";
import { listAttendance } from "@/lib/api/attendance";
import { listDevices } from "@/lib/api/devices";
import { listLocations } from "@/lib/api/locations";
import { apiAttendanceToLiveEntry } from "@/lib/api/mappers";
import { deviceEventsAdmin, employeeSubAdmin } from "@/lib/api/admin";
import { useAuth } from "@/context/auth-context";
import type { AttendanceApiRecord } from "@/types/attendance";
import type { Device } from "@/types/devices";
import type { Employee } from "@/types/employees";
import type { OrgRow } from "@/types/organization";

type QuickModalKey = "employee" | "location" | "report";

const quickActions: Array<
  | { label: string; icon: typeof Plus; primary: boolean; modal: QuickModalKey }
  | { label: string; icon: typeof Plus; primary: boolean; href: string }
> = [
  { label: "Add Employee", icon: Plus, primary: true, modal: "employee" },
  { label: "Add Location", icon: Plus, primary: true, modal: "location" },
  { label: "View Attendance", icon: Search, primary: false, href: "/attendance" },
  { label: "View Architecture", icon: LayoutGrid, primary: false, href: "/architecture" },
  { label: "Generate Report", icon: CalendarDays, primary: false, modal: "report" },
];

type FeedRow = {
  id: string;
  name: string;
  dept: string;
  location: string;
  method: "face" | "rfid" | "fingerprint";
  time: string;
  status: { label: string; late?: boolean };
};

const methodMeta: Record<FeedRow["method"], { label: string; tone: "info" | "primary" | "success"; icon: React.ReactNode }> = {
  face: { label: "Face Verify", tone: "info", icon: <ScanFace className="h-3 w-3" /> },
  rfid: { label: "RFID Card", tone: "primary", icon: <CreditCard className="h-3 w-3" /> },
  fingerprint: { label: "Fingerprint", tone: "success", icon: <Fingerprint className="h-3 w-3" /> },
};

function DashboardHeader() {
  return (
    <div className="min-w-0">
      <h1 className="truncate text-lg font-bold leading-tight text-foreground">Smart Attendance Control Panel</h1>
      <p className="truncate text-xs text-foreground-muted">Real-time workforce intelligence across all locations</p>
    </div>
  );
}

function HeaderActions() {
  const [today, setToday] = React.useState("");
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToday(new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" }));
  }, []);
  return (
    <>
      <button
        type="button"
        className="hidden h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground-secondary transition-colors hover:bg-surface-muted sm:inline-flex"
      >
        <CalendarDays className="h-4 w-4 text-cta" />
        Today, {today}
        <ChevronDown className="h-3.5 w-3.5 text-foreground-muted" />
      </button>
      <span className="relative">
        <IconButton label="Notifications" variant="ghost" className="border border-border bg-surface">
          <Bell className="h-[18px] w-[18px] text-foreground-secondary" />
        </IconButton>
        <span className="pointer-events-none absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-danger ring-2 ring-surface" />
      </span>
      <Avatar name="Aryan Sharma" size="sm" status="online" />
    </>
  );
}

interface DashboardData {
  employeesTotal: number;
  recordsToday: AttendanceApiRecord[];
  employees: Employee[];
  devices: Device[];
  locationsCount: number;
  criticalEvents: number;
  eventsBySeverity: { label: string; value: number }[];
  fieldOnLocation: number;
}

export default function AdminDashboardPage() {
  const [openModal, setOpenModal] = React.useState<QuickModalKey | null>(null);
  const closeModal = React.useCallback(() => setOpenModal(null), []);
  const { user } = useAuth();
  const tenantNumericId = user?.tenant_id ?? user?.tenantId ?? null;
  const [data, setData] = React.useState<DashboardData | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    const today = new Date().toISOString().slice(0, 10);
    Promise.all([
      listEmployees().catch(() => ({ employees: [] as Employee[], total: 0 })),
      listAttendance(tenantNumericId, { from: today, to: today, perPage: 100, page: 1 }).catch(() => ({
        records: [] as AttendanceApiRecord[],
        total: 0,
      })),
      listDevices().catch(() => [] as Device[]),
      listLocations("", tenantNumericId).catch(() => [] as OrgRow[]),
      deviceEventsAdmin.list({ severity: "critical", per_page: 1, page: 1 }).catch(() => ({ total: 0 })),
      employeeSubAdmin.tracking.currentLocations({ per_page: 1, page: 1 }).catch(() => ({ total: 0 })),
      Promise.all(
        (["critical", "error", "warning", "info"] as const).map((severity) =>
          deviceEventsAdmin.list({ severity, per_page: 1, page: 1 }).catch(() => ({ total: 0 }))
        )
      ),
    ]).then(([emps, att, devs, locs, critical, currentLocs, severityResults]) => {
      if (cancelled) return;
      setData({
        employeesTotal: emps.total,
        recordsToday: att.records,
        employees: emps.employees,
        devices: devs,
        locationsCount: locs.length,
        criticalEvents: critical.total,
        eventsBySeverity: (["critical", "error", "warning", "info"] as const).map((severity, i) => ({
          label: severity[0].toUpperCase() + severity.slice(1),
          value: severityResults[i]?.total ?? 0,
        })),
        fieldOnLocation: currentLocs.total,
      });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const records = data?.recordsToday ?? [];
  const present = records.filter((r) => r.status !== "absent" && r.checkInAt).length;
  const absent = records.filter((r) => r.status === "absent").length;
  const late = records.filter((r) => r.lateMinutes > 0).length;
  const totalToday = Math.max(records.length, data?.employeesTotal ?? 0, 1);
  const pct = (n: number) => `${((n / totalToday) * 100).toFixed(1)}%`;

  const attendanceSplit = [
    { label: "Present", value: pct(present), width: pct(present), className: "bg-success" },
    { label: "Late", value: pct(late), width: pct(late), className: "bg-warning" },
    { label: "Absent", value: pct(absent), width: pct(absent), className: "bg-danger" },
  ];

  const employeeById = React.useMemo(
    () => new Map((data?.employees ?? []).map((e) => [e.id, e])),
    [data]
  );

  const feed: FeedRow[] = React.useMemo(() => {
    return records.slice(0, 6).map((record) => {
      const emp = record.employeePublicId ? employeeById.get(record.employeePublicId) : undefined;
      const entry = apiAttendanceToLiveEntry(record, emp ? { employeeName: emp.fullName, department: emp.department, location: emp.location } : undefined);
      return {
        id: entry.id,
        name: entry.employeeName,
        dept: entry.department,
        location: entry.location,
        method: entry.method === "rfid" || entry.method === "fingerprint" ? entry.method : "face",
        time: entry.timestamp,
        status: { label: entry.verification === "late-entry" ? "Late" : "On Time", late: entry.verification === "late-entry" },
      };
    });
  }, [records, employeeById]);

  const methodDistribution = React.useMemo(() => {
    const buckets = { face: 0, rfid: 0, fingerprint: 0, other: 0 };
    for (const r of records) {
      const source = (r.checkInSource ?? "").toLowerCase();
      if (source.includes("rfid")) buckets.rfid += 1;
      else if (source.includes("finger")) buckets.fingerprint += 1;
      else if (source.includes("face")) buckets.face += 1;
      else buckets.other += 1;
    }
    return [
      { name: "Face Verify", value: buckets.face, color: "#2563eb" },
      { name: "RFID / Smartcard", value: buckets.rfid, color: "#16a34a" },
      { name: "Fingerprint", value: buckets.fingerprint, color: "#d97706" },
      ...(buckets.other ? [{ name: "Other", value: buckets.other, color: "#64748b" }] : []),
    ].filter((m) => m.value > 0);
  }, [records]);

  const devicesOnline = (data?.devices ?? []).filter((d) => d.connectionStatus === "online" || d.status === "active" || d.status === "online").length;
  const devicesOffline = (data?.devices ?? []).length - devicesOnline;

  const activity = React.useMemo(() => {
    const items: { tone: string; text: string; time: string }[] = [];
    for (const record of records.slice(0, 4)) {
      const emp = record.employeePublicId ? employeeById.get(record.employeePublicId) : undefined;
      items.push({
        tone: record.lateMinutes > 0 ? "bg-warning" : "bg-success",
        text: `${record.status === "absent" ? " marked absent" : ` checked in`}${emp ? ` — ${emp.fullName}` : ""}`,
        time: record.checkInAt ?? record.attendanceDate,
      });
    }
    if (data && data.criticalEvents > 0) {
      items.push({ tone: "bg-danger", text: `${data.criticalEvents} critical device event(s) need attention`, time: "recent" });
    }
    return items.length ? items : [{ tone: "bg-secondary", text: "No recent activity yet", time: "—" }];
  }, [records, employeeById, data]);

  const totalMethodLogs = methodDistribution.reduce((sum, m) => sum + m.value, 0);

  return (
    <DashboardLayout guarded={false} header={<DashboardHeader />} headerActions={<HeaderActions />} width="full" className="space-y-5 pb-4">
      <div className="relative">
        <Input
          leftIcon={<Search />}
          rightIcon={
            <kbd className="rounded border border-border bg-surface-muted px-1.5 py-0.5 text-[10px] font-semibold text-foreground-muted">⌘ K</kbd>
          }
          className="h-11 rounded-lg pl-10 text-sm"
          placeholder="Quick search for employees, locations, reports..."
          aria-label="Search"
        />
      </div>

      <StatGrid cols={4}>
        <StatCard
          label="Total Employees"
          value={data ? data.employeesTotal : "—"}
          tone="success"
          icon={<Users />}
          footer={<span className="font-semibold text-success">From employees API</span>}
        />
        <StatCard
          label="Present Today"
          value={data ? present : "—"}
          tone="success"
          icon={<UserCheck />}
          footer={<span className="font-semibold text-success">{data ? `${pct(present)} of staff` : ""}</span>}
        />
        <StatCard
          label="Absent Today"
          value={data ? absent : "—"}
          tone="danger"
          icon={<UserX />}
          footer={<span className="font-semibold text-danger">{data ? `${pct(absent)} of staff` : ""}</span>}
        />
        <StatCard
          label="Late Today"
          value={data ? late : "—"}
          tone="warning"
          icon={<Clock />}
          footer={<span className="font-semibold text-warning">{data ? `${pct(late)} of staff` : ""}</span>}
        />
      </StatGrid>

      <StatGrid cols={4}>
        <StatCard
          label="Total Locations"
          value={data ? data.locationsCount : "—"}
          tone="info"
          icon={<MapPin />}
          footer={<span className="font-semibold text-secondary">Active</span>}
        />
        <StatCard
          label="Devices Online"
          value={data ? devicesOnline : "—"}
          tone="accent"
          icon={<Briefcase />}
          footer={<span className="font-semibold text-secondary">Reporting heartbeat</span>}
        />
        <StatCard
          label="Devices Offline"
          value={data ? `${devicesOffline} Devices` : "—"}
          tone="danger"
          accent
          icon={<MonitorOff />}
        />
        <StatCard
          label="Critical Device Events"
          value={data ? `${data.criticalEvents} Events` : "—"}
          tone="danger"
          accent
          icon={<ShieldAlert />}
        />
      </StatGrid>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Quick Actions" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {quickActions.map((action) => (
              <Button
                key={action.label}
                href={"href" in action ? action.href : undefined}
                onClick={"modal" in action ? () => setOpenModal(action.modal) : undefined}
                className={cn(
                  "h-10 w-full rounded-lg text-sm font-semibold",
                  action.primary
                    ? "bg-cta text-white hover:bg-cta-hover active:bg-cta-active"
                    : "border border-border-strong bg-surface text-foreground-secondary hover:bg-surface-muted hover:text-foreground"
                )}
                leftIcon={<action.icon className="h-4 w-4" />}
              >
                {action.label}
              </Button>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Recent System Activity"
            action={
              <Link href="/logs" className="text-xs font-semibold text-cta hover:underline">
                View All
              </Link>
            }
          />
          <ul className="divide-y divide-border">
            {activity.map((item, i) => (
              <li key={`${item.text}-${i}`} className="flex items-start gap-3 py-2.5 first:pt-0 last:border-0 last:pb-0">
                <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", item.tone)} aria-hidden />
                <p className="min-w-0 flex-1 text-[13px] leading-relaxed text-foreground-secondary">
                  {item.text} <span className="text-foreground-muted">• {item.time}</span>
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <CardHeader title="Today's Attendance Status" />
        <div className="flex h-5 w-full overflow-hidden rounded-full bg-neutral-bg">
          {attendanceSplit.map((seg) => (
            <div key={seg.label} className={cn("flex items-center overflow-hidden", seg.className)} style={{ width: seg.width }} title={`${seg.label} ${seg.value}`} />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
          {attendanceSplit.map((seg) => (
            <span key={seg.label} className="inline-flex items-center gap-2 text-xs text-foreground-secondary">
              <span className={cn("h-2.5 w-2.5 rounded-full", seg.className)} aria-hidden />
              <span className="font-medium">{seg.label}</span>
              <span className="font-semibold text-foreground">{seg.value}</span>
            </span>
          ))}
        </div>
      </Card>

      <Card padding="none">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h3 className="text-base font-semibold leading-tight text-primary">Live Attendance Feed</h3>
            <p className="mt-0.5 text-sm text-foreground-muted">Employees clocking in/out in real time</p>
          </div>
          <Badge tone="success" variant="soft" dot>
            Auto Refreshing
          </Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-border bg-row-alt text-[11px] uppercase tracking-wider text-subheading">
                <th className="px-5 py-3 font-semibold">Staff</th>
                <th className="px-5 py-3 font-semibold">Location</th>
                <th className="px-5 py-3 font-semibold">Method</th>
                <th className="px-5 py-3 font-semibold">Time</th>
                <th className="px-5 py-3 text-right font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {feed.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-foreground-muted">
                    No check-ins recorded for today yet.
                  </td>
                </tr>
              ) : (
                feed.map((row) => {
                  const method = methodMeta[row.method];
                  return (
                    <tr key={row.id} className="transition-colors hover:bg-surface-muted">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={row.name} size="xs" />
                          <div className="min-w-0 leading-tight">
                            <p className="truncate text-[13px] font-semibold text-foreground">{row.name}</p>
                            <p className="truncate text-[11px] text-foreground-muted">{row.dept}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-[13px] text-foreground-secondary">{row.location}</td>
                      <td className="px-5 py-3">
                        <Badge tone={method.tone} variant="soft" leftIcon={method.icon}>
                          {method.label}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-[13px] font-medium tabular-nums text-foreground">{row.time}</td>
                      <td className="px-5 py-3 text-right">
                        <Badge tone={row.status.late ? "warning" : "success"} variant="soft">
                          {row.status.label}
                        </Badge>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3 text-xs text-foreground-muted">
          <span>
            Showing {feed.length} of {present} check-ins today
          </span>
          <Link href="/attendance" className="inline-flex items-center gap-1 font-semibold text-cta hover:underline">
            View All Attendance
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader title="Attendance Method Distribution" />
          <div className="h-48 w-full">
            {methodDistribution.length ? (
              <DonutChart data={methodDistribution} centerValue={String(totalMethodLogs)} centerLabel="Total Logs" thickness={20} />
            ) : (
              <p className="flex h-full items-center justify-center text-sm text-foreground-muted">No check-in sources today yet.</p>
            )}
          </div>
          <ul className="mt-4 space-y-2">
            {methodDistribution.map((m) => (
              <li key={m.name} className="flex items-center gap-2 text-xs text-foreground-secondary">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.color }} aria-hidden />
                <span className="flex-1">{m.name}</span>
                <span className="font-semibold text-foreground">{m.value}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Field Workforce Location" />
          <div
            className="relative h-44 overflow-hidden rounded-lg border border-border"
            style={{ background: "linear-gradient(135deg, #e6f2e8 0%, #dcedf7 100%)" }}
            aria-hidden
          >
            <div
              className="absolute inset-0 opacity-60"
              style={{
                backgroundImage: "linear-gradient(#94a3b833 1px, transparent 1px), linear-gradient(90deg, #94a3b833 1px, transparent 1px)",
                backgroundSize: "28px 28px",
              }}
            />
            <span className="absolute left-[38%] top-[30%] h-3 w-3 rounded-full bg-cta/80 ring-4 ring-cta/20" />
            <span className="absolute left-[64%] top-[52%] h-3 w-3 rounded-full bg-success/80 ring-4 ring-success/20" />
            <span className="absolute left-[52%] top-[64%] h-3 w-3 rounded-full bg-warning/80 ring-4 ring-warning/20" />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <MapPin className="h-8 w-8 fill-danger text-danger drop-shadow" />
            </span>
          </div>

          <div className="mt-4 flex items-end justify-between">
            <div>
              <p className="text-2xl font-bold leading-none text-primary">{data ? data.fieldOnLocation : "—"}</p>
              <p className="mt-1 text-xs text-foreground-muted">Field Employees With Current Location</p>
            </div>
            <Link href="/locations" className="text-xs font-semibold text-cta hover:underline">
              View Map
            </Link>
          </div>
        </Card>

        <Card>
          <CardHeader title="Device Event Severity" />
          <div className="py-2 text-center">
            <p className="text-5xl font-bold leading-none text-danger">{data ? data.criticalEvents : "—"}</p>
            <p className="mt-2 text-xs text-foreground-muted">critical events</p>
          </div>
          <ul className="mt-4 space-y-2">
            {(data?.eventsBySeverity ?? []).map((alert) => (
              <li key={alert.label} className="flex items-center justify-between rounded-md bg-danger-bg px-3 py-2 text-xs">
                <span className="inline-flex items-center gap-2 text-foreground-secondary">
                  <ShieldAlert className="h-3.5 w-3.5 text-danger" />
                  {alert.label}
                </span>
                <span className="font-bold text-danger">{alert.value}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <QuickAddEmployeeModal open={openModal === "employee"} onClose={closeModal} />
      <QuickAddLocationModal open={openModal === "location"} onClose={closeModal} />
      <QuickGenerateReportModal open={openModal === "report"} onClose={closeModal} />
    </DashboardLayout>
  );
}
