"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Clock, LogOut, UserCheck, UserX } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { FilterSelect } from "@/components/common/FilterSelect";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { StatCard, StatGrid } from "@/components/common/StatCard";
import { ChartCard, LineChart, DonutChart } from "@/components/charts";
import {
  AttendancePageTitle,
  AttendanceHeaderActions,
  AttendanceGlobalSearch,
  methodMeta,
} from "@/components/features/attendance";
import {
  departmentFilterOptions,
  dateRangeOptions,
  hubOptions,
} from "@/config/attendance-options";
import { listAttendance } from "@/lib/api/attendance";
import { listEmployees } from "@/lib/api/employees";
import { apiAttendanceToTodayLog } from "@/lib/api/mappers";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/components/ui/Toast";
import type { AttendanceApiRecord, AttendanceTodayLog } from "@/types/attendance";
import { cn } from "@/lib/utils";

export default function AttendanceDashboardPage() {
  const toast = useToast();
  const { user } = useAuth();
  const envTenant = Number(process.env.NEXT_PUBLIC_TENANT_ID);
  const tenantNumericId =
    user?.tenant_id ?? user?.tenantId ?? (Number.isFinite(envTenant) && envTenant > 0 ? envTenant : null);

  const [dateRange, setDateRange] = React.useState("7d");
  const [hub, setHub] = React.useState("all");
  const [department, setDepartment] = React.useState("all");
  const [segment, setSegment] = React.useState("factory");

const [todayLog, setTodayLog] = React.useState<AttendanceTodayLog[]>([]);
const [weeklyRate, setWeeklyRate] = React.useState<{ day: string; rate: number }[]>([]);
const [authShare, setAuthShare] = React.useState<{ label: string; value: number; color: string }[]>([]);
const [stats, setStats] = React.useState({ present: 0, absent: 0, late: 0, early: 0, totalEmployees: 0 });
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      let byId = new Map<string, { fullName: string; department: string }>();
      let totalEmployees: number | null = null;
      try {
        const { employees, total } = await listEmployees();
        byId = new Map(employees.map((e) => [e.id, { fullName: e.fullName, department: e.department }]));
        totalEmployees = total;
      } catch {
        // absent count falls back to 0 below
      }
      try {
        const weekStartDate = new Date();
        weekStartDate.setDate(weekStartDate.getDate() - 6);
        const { records } = await listAttendance(tenantNumericId, {
          from: weekStartDate.toISOString().slice(0, 10),
          to: new Date().toISOString().slice(0, 10),
          perPage: 100,
          page: 1,
        });
        if (cancelled) return;
        const todayKey = new Date().toISOString().slice(0, 10);
        const todays = records.filter((r: AttendanceApiRecord) => r.attendanceDate.slice(0, 10) === todayKey);
        const presentIds = new Set(todays.filter((r) => r.checkInAt).map((r) => r.employeePublicId));
        setTodayLog(
          todays
            .filter((r) => r.checkInAt)
            .sort((a, b) => String(b.checkInAt).localeCompare(String(a.checkInAt)))
            .map((r) => {
              const emp = byId.get(r.employeePublicId);
              return apiAttendanceToTodayLog(
                r,
                emp ? { employeeName: emp.fullName, department: emp.department } : undefined
              );
            })
        );
        setStats({
          present: presentIds.size,
          absent: totalEmployees !== null ? Math.max(0, totalEmployees - presentIds.size) : todays.filter((r) => r.status === "absent").length,
          late: todays.filter((r) => r.lateMinutes > 0).length,
          early: todays.filter((r) => r.earlyDepartureMinutes > 0).length,
          totalEmployees: totalEmployees ?? presentIds.size,
        });
        // Weekly attendance rate from the fetched week (distinct present / total employees).
        const denom = totalEmployees ?? presentIds.size;
        const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        const weekly: { day: string; rate: number }[] = [];
        for (let offset = 6; offset >= 0; offset -= 1) {
          const d = new Date();
          d.setDate(d.getDate() - offset);
          const key = d.toISOString().slice(0, 10);
          const presentThatDay = new Set(
            records.filter((r: AttendanceApiRecord) => r.attendanceDate.slice(0, 10) === key && r.checkInAt).map((r: AttendanceApiRecord) => r.employeePublicId)
          ).size;
          weekly.push({ day: dayLabels[d.getDay()], rate: denom > 0 ? Number(((presentThatDay / denom) * 100).toFixed(1)) : 0 });
        }
        setWeeklyRate(weekly);
        // Auth method share from today's check-in sources.
        const buckets = { rfid: 0, face: 0, fingerprint: 0, other: 0 };
        for (const r of todays) {
          if (!r.checkInAt) continue;
          const source = (r.checkInSource ?? "").toLowerCase();
          if (source.includes("rfid")) buckets.rfid += 1;
          else if (source.includes("finger")) buckets.fingerprint += 1;
          else if (source.includes("face")) buckets.face += 1;
          else buckets.other += 1;
        }
        const totalChecks = buckets.rfid + buckets.face + buckets.fingerprint + buckets.other;
        const share = (n: number) => (totalChecks > 0 ? Math.round((n / totalChecks) * 100) : 0);
        setAuthShare([
          { label: "RFID Smartcard", value: share(buckets.rfid), color: "#2563eb" },
          { label: "Face ID Scan", value: share(buckets.face), color: "#16a34a" },
          { label: "Fingerprint Scanner", value: share(buckets.fingerprint), color: "#d97706" },
          ...(buckets.other > 0 ? [{ label: "Other", value: share(buckets.other), color: "#64748b" }] : []),
        ]);
        setLoadError(null);
      } catch (err) {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : "Failed to load attendance.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tick, tenantNumericId]);

  const pct = (n: number) => (stats.totalEmployees > 0 ? `${((n / stats.totalEmployees) * 100).toFixed(1)}%` : "—");

  return (
    <DashboardLayout
      guarded={false}
      header={
        <AttendancePageTitle
          title="Attendance Overview"
          subtitle="Smart analysis across factory floor environments and field operatives"
        />
      }
      headerActions={<AttendanceHeaderActions />}
      width="full"
      className="space-y-5 pb-4"
    >
      <AttendanceGlobalSearch />

      {loadError && (
        <div className="flex items-center justify-between rounded-lg border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => {
              setLoadError(null);
              setTick((t) => t + 1);
              toast.info("Retrying…");
            }}
            className="font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      {/* Filter row */}
      <div className="flex flex-wrap items-center gap-2.5">
        <FilterSelect label="Date Range" value={dateRange} options={dateRangeOptions} onChange={setDateRange} allValue="7d" />
        <FilterSelect label="Location" value={hub} options={hubOptions} onChange={setHub} />
        <FilterSelect label="Department" value={department} options={departmentFilterOptions} onChange={setDepartment} />
        <div className="inline-flex overflow-hidden rounded-md border border-border">
          <button
            type="button"
            onClick={() => setSegment("factory")}
            className={cn(
              "h-8 px-3.5 text-xs font-semibold transition-colors",
              segment === "factory" ? "bg-primary text-white" : "bg-surface text-foreground-secondary hover:bg-surface-muted"
            )}
          >
            Factory floor
          </button>
          <button
            type="button"
            onClick={() => setSegment("field")}
            className={cn(
              "h-8 px-3.5 text-xs font-semibold transition-colors",
              segment === "field" ? "bg-primary text-white" : "bg-surface text-foreground-secondary hover:bg-surface-muted"
            )}
          >
            Field Staff
          </button>
        </div>
      </div>

      {/* Primary stats */}
      <StatGrid cols={4}>
        <StatCard
          label="Total Present"
          value={stats.present}
          tone="success"
          icon={<UserCheck />}
          footer={<span className="font-semibold text-success">{pct(stats.present)} Active</span>}
        />
        <StatCard
          label="Total Absent"
          value={stats.absent}
          tone="danger"
          icon={<UserX />}
          footer={<span className="font-semibold text-danger">{pct(stats.absent)} Off</span>}
        />
        <StatCard
          label="Late Arrivals"
          value={stats.late}
          tone="warning"
          icon={<Clock />}
          footer={<span className="font-semibold text-warning">{pct(stats.late)} Delay</span>}
        />
        <StatCard
          label="Early Departures"
          value={stats.early}
          tone="info"
          icon={<LogOut />}
          footer={<span className="font-semibold text-secondary">{pct(stats.early)} Early</span>}
        />
      </StatGrid>

      {/* Chart + auth share + verification */}
      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard
          title="Weekly Attendance Rate (%)"
          action={
            <span className="text-xs font-semibold text-success">
              Avg: {weeklyRate.length ? `${(weeklyRate.reduce((sum, d) => sum + d.rate, 0) / weeklyRate.length).toFixed(1)}%` : "—"}
            </span>
          }
          height={280}
        >
          <LineChart
            data={weeklyRate}
            series={[{ key: "rate", label: "Attendance Rate", color: "#2563eb" }]}
            xKey="day"
            area
            curved
            showDots
            yFormatter={(v) => `${v}%`}
            tooltipFormatter={(v) => `${v}%`}
          />
        </ChartCard>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Auth Method Share" />
            <ul className="space-y-4">
              {authShare.map((m) => (
                <li key={m.label}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground-secondary">{m.label}</span>
                    <span className="font-bold text-foreground tabular-nums">{m.value}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-bg">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${m.value}%`, backgroundColor: m.color }}
                      role="progressbar"
                      aria-valuenow={m.value}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={m.label}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Verification Success Rate" />
            <div className="flex items-center gap-6">
              <div className="h-32 w-32 shrink-0">
                <DonutChart
                  data={[]}
                  gauge={{
                    value: stats.present + stats.absent > 0 ? Math.round((stats.present / (stats.present + stats.absent)) * 100) : 0,
                    max: 100,
                    color: "#16a34a",
                  }}
                  centerValue={`${stats.present + stats.absent > 0 ? Math.round((stats.present / (stats.present + stats.absent)) * 100) : 0}%`}
                  centerLabel="Success"
                  thickness={14}
                />
              </div>
              <ul className="space-y-3 text-xs">
                <li className="flex items-center gap-2.5 text-foreground-secondary">
                  <span className="h-2.5 w-2.5 rounded-full bg-success" aria-hidden />
                  Success <span className="font-bold text-foreground tabular-nums">({stats.present})</span>
                </li>
                <li className="flex items-center gap-2.5 text-foreground-secondary">
                  <span className="h-2.5 w-2.5 rounded-full bg-danger" aria-hidden />
                  Failed attempts <span className="font-bold text-foreground tabular-nums">({stats.absent})</span>
                </li>
              </ul>
            </div>
          </Card>
        </div>
      </div>

      {/* Today's log */}
      <Card padding="none">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h3 className="text-base font-semibold leading-tight text-primary">Today&apos;s Attendance Log</h3>
            <p className="mt-0.5 text-sm text-foreground-muted">Chronological verification events from all gates</p>
          </div>
          <Badge tone="success" variant="soft" dot>
            Live
          </Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="border-b border-border bg-row-alt text-[11px] uppercase tracking-wider text-subheading">
                <th className="px-5 py-3 font-semibold">Time</th>
                <th className="px-5 py-3 font-semibold">Employee Name</th>
                <th className="px-5 py-3 font-semibold">Department</th>
                <th className="px-5 py-3 font-semibold">Auth Method</th>
                <th className="px-5 py-3 text-right font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {todayLog.map((row, i) => {
                const method = methodMeta[row.method];
                return (
                  <tr key={`${row.time}-${row.employeeName}-${i}`} className="transition-colors hover:bg-surface-muted">
                    <td className="px-5 py-3 text-[13px] font-medium tabular-nums text-foreground">{row.time}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={row.employeeName} size="xs" />
                        <span className="text-[13px] font-semibold text-foreground">{row.employeeName}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-[13px] text-foreground-secondary">{row.department}</td>
                    <td className="px-5 py-3">
                      <Badge
                        tone={row.method === "face" ? "info" : row.method === "rfid" ? "primary" : "warning"}
                        variant="soft"
                      >
                        {method.label}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Badge tone={row.status === "success" ? "success" : "danger"} variant="soft">
                        {row.status === "success" ? "Success" : "Failed"}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3 text-xs text-foreground-muted">
          <span>Showing {todayLog.length} check-ins today</span>
          <div className="flex items-center gap-4">
            <Link href="/attendance/live" className="inline-flex items-center gap-1 font-semibold text-cta hover:underline">
              Live Terminal
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link href="/attendance/records" className="inline-flex items-center gap-1 font-semibold text-cta hover:underline">
              View All Records
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </Card>
    </DashboardLayout>
  );
}
