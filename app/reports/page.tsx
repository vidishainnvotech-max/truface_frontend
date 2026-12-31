"use client";

import * as React from "react";
import { Download } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";
import {
  attendanceAdmin,
  employeeReportsAdmin,
  payrollAdmin,
  pickData,
  type Query,
  type Row,
} from "@/lib/api/admin";

function flattenRows(rows: Row[]): Row[] {
  const out: Row[] = [];
  for (const row of rows) {
    if (Array.isArray(row)) out.push(...(row as Row[]));
    else out.push(row);
  }
  return out;
}

function DataTable({ rows, emptyHint }: { rows: Row[]; emptyHint: string }) {
  const columns = React.useMemo(() => {
    const keys: string[] = [];
    for (const row of rows) {
      for (const key of Object.keys(row)) {
        if (!keys.includes(key) && keys.length < 6) keys.push(key);
      }
    }
    return keys;
  }, [rows]);

  if (rows.length === 0) {
    return <p className="rounded-lg border border-border bg-surface px-4 py-6 text-sm text-foreground-muted">{emptyHint}</p>;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {columns.map((col) => (
            <TableHead key={col}>{col.replaceAll("_", " ")}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row, i) => (
          <TableRow key={i}>
            {columns.map((col) => {
              const value = row[col];
              return (
                <TableCell key={col}>
                  {value === null || value === undefined || value === "" ? "—" : typeof value === "object" ? JSON.stringify(value) : String(value)}
                </TableCell>
              );
            })}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold text-primary">{title}</h3>
      {children}
    </section>
  );
}

function EmployeeReports() {
  const toast = useToast();
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");
  const [summary, setSummary] = React.useState<Row[]>([]);
  const [list, setList] = React.useState<Row[]>([]);
  const [byDepartment, setByDepartment] = React.useState<Row[]>([]);
  const [byDesignation, setByDesignation] = React.useState<Row[]>([]);
  const [byEmploymentType, setByEmploymentType] = React.useState<Row[]>([]);
  const [byStatus, setByStatus] = React.useState<Row[]>([]);
  const [byJoining, setByJoining] = React.useState<Row[]>([]);
  const [loading, setLoading] = React.useState(false);

  const query: Query = {
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(status ? { status } : {}),
    ...(dateFrom ? { date_from: dateFrom } : {}),
    ...(dateTo ? { date_to: dateTo } : {}),
    per_page: 50,
    page: 1,
  };

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const [s, l, d, dg, et, st, jt] = await Promise.all([
        employeeReportsAdmin.summary(query),
        employeeReportsAdmin.list(query),
        employeeReportsAdmin.departmentWise(query),
        employeeReportsAdmin.designationWise(query),
        employeeReportsAdmin.employmentTypeWise(query),
        employeeReportsAdmin.statusWise(query),
        employeeReportsAdmin.joiningTrend(query),
      ]);
      setSummary(s.rows);
      setList(flattenRows(l.rows));
      setByDepartment(flattenRows(d.rows));
      setByDesignation(flattenRows(dg.rows));
      setByEmploymentType(flattenRows(et.rows));
      setByStatus(flattenRows(st.rows));
      setByJoining(flattenRows(jt.rows));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load employee reports.");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const totalEmployees = summary[0]?.total_employees;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-2 rounded-lg border border-border bg-surface p-4">
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Search</span>
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or code" className="w-44" />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Status</span>
          <Select
            options={[
              { value: "", label: "All statuses" },
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" },
            ]}
            value={status}
            onChange={setStatus}
            className="w-40"
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Date From</span>
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Date To</span>
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </label>
        <Button onClick={() => void load()} loading={loading}>
          Apply filters
        </Button>
        <Button variant="outline" leftIcon={<Download className="h-4 w-4" />} href={employeeReportsAdmin.exportUrl(query as Query)}>
          Export CSV
        </Button>
      </div>

      {typeof totalEmployees === "number" && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-lg border border-border bg-surface px-4 py-3">
            <p className="text-xs text-foreground-muted">Total employees</p>
            <p className="mt-1 text-2xl font-semibold">{totalEmployees}</p>
          </div>
        </div>
      )}

      <Section title="Employee list">
        <DataTable rows={list} emptyHint={loading ? "Loading…" : "No employees match these filters."} />
      </Section>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Section title="By department">
          <DataTable rows={byDepartment} emptyHint="No department breakdown." />
        </Section>
        <Section title="By designation">
          <DataTable rows={byDesignation} emptyHint="No designation breakdown." />
        </Section>
        <Section title="By employment type">
          <DataTable rows={byEmploymentType} emptyHint="No employment-type breakdown." />
        </Section>
        <Section title="By status">
          <DataTable rows={byStatus} emptyHint="No status breakdown." />
        </Section>
      </div>
      <Section title="Joining trend">
        <DataTable rows={byJoining} emptyHint="No joining trend data." />
      </Section>
    </div>
  );
}

function AttendanceReports() {
  const toast = useToast();
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [summary, setSummary] = React.useState<Record<string, number> | null>(null);
  const [rows, setRows] = React.useState<Row[]>([]);
  const [loading, setLoading] = React.useState(false);

  const query: Query = {
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
    ...(status ? { status } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
  };

  const load = async () => {
    setLoading(true);
    try {
      const body = await attendanceAdmin.summary({ ...query, per_page: 50, page: 1 });
      const data = pickData<Row>(body);
      const summaryMap = (body as unknown as { summary?: Record<string, number> }).summary ?? (data?.summary as Record<string, number> | undefined);
      setSummary(summaryMap ?? null);
      const list = Array.isArray(data?.data) ? (data.data as Row[]) : Array.isArray(body.data) ? (body.data as Row[]) : [];
      setRows(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load attendance report.");
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-2 rounded-lg border border-border bg-surface p-4">
        <label className="space-y-1.5">
          <span className="text-sm font-medium">From</span>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">To</span>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Status</span>
          <Select
            options={[
              { value: "", label: "All statuses" },
              { value: "present", label: "Present" },
              { value: "absent", label: "Absent" },
              { value: "half_day", label: "Half Day" },
            ]}
            value={status}
            onChange={setStatus}
            className="w-40"
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Search</span>
          <Input value={search} onChange={(e) => setSearch(e.target.value)} className="w-40" />
        </label>
        <Button onClick={() => void load()} loading={loading}>
          Apply filters
        </Button>
        <Button variant="outline" leftIcon={<Download className="h-4 w-4" />} href={attendanceAdmin.exportUrl(query)}>
          Export CSV
        </Button>
        <Button variant="ghost" leftIcon={<Download className="h-4 w-4" />} href={attendanceAdmin.exportUrl({ ...query, format: "json" })}>
          Export JSON
        </Button>
      </div>

      {summary && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Object.entries(summary).map(([key, value]) => (
            <div key={key} className="rounded-lg border border-border bg-surface px-4 py-3">
              <p className="text-xs capitalize text-foreground-muted">{key.replaceAll("_", " ")}</p>
              <p className="mt-1 text-2xl font-semibold">{value}</p>
            </div>
          ))}
        </div>
      )}

      <Section title="Attendance records">
        <DataTable rows={rows} emptyHint={loading ? "Loading…" : "No attendance records for these filters."} />
      </Section>
    </div>
  );
}

function PayrollReports() {
  const toast = useToast();
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [runId, setRunId] = React.useState("");
  const [summary, setSummary] = React.useState<Row | null>(null);
  const [rows, setRows] = React.useState<Row[]>([]);
  const [loading, setLoading] = React.useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [sum, exp] = await Promise.all([
        payrollAdmin.reports.summary({ ...(from ? { from } : {}), ...(to ? { to } : {}) }),
        payrollAdmin.reports.exportData(runId.trim() ? { payroll_run_id: Number(runId) } : {}),
      ]);
      setSummary(sum);
      setRows(flattenRows([exp.data as Row].filter(Boolean)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load payroll report.");
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-2 rounded-lg border border-border bg-surface p-4">
        <label className="space-y-1.5">
          <span className="text-sm font-medium">From</span>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">To</span>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Payroll Run ID (export)</span>
          <Input type="number" value={runId} onChange={(e) => setRunId(e.target.value)} className="w-40" />
        </label>
        <Button onClick={() => void load()} loading={loading}>
          Apply filters
        </Button>
      </div>
      {summary && (
        <div className="grid grid-cols-3 gap-3">
          {(["gross_total", "deduction_total", "net_total"] as const).map((key) => (
            <div key={key} className="rounded-lg border border-border bg-surface px-4 py-3">
              <p className="text-xs text-foreground-muted">{key.replaceAll("_", " ")}</p>
              <p className="mt-1 text-2xl font-semibold">{String(summary[key] ?? "—")}</p>
            </div>
          ))}
        </div>
      )}
      <Section title="Payroll export data">
        <DataTable rows={rows} emptyHint={loading ? "Loading…" : "No payroll export rows."} />
      </Section>
    </div>
  );
}

export default function ReportsPage() {
  const [tab, setTab] = React.useState("employees");
  return (
    <DashboardLayout
      guarded={false}
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Reports</h1>
          <p className="truncate text-xs text-foreground-muted">Employee, attendance and payroll reports from the API</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <Tabs
        items={[
          { value: "employees", label: "Employee Reports" },
          { value: "attendance", label: "Attendance" },
          { value: "payroll", label: "Payroll" },
        ]}
        value={tab}
        onChange={setTab}
        variant="underline"
      />
      {tab === "employees" && <EmployeeReports />}
      {tab === "attendance" && <AttendanceReports />}
      {tab === "payroll" && <PayrollReports />}
    </DashboardLayout>
  );
}
