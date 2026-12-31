"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { payrollAdmin, pickRows, type Row } from "@/lib/api/admin";
import {
  payrollAdjustmentsConfig,
  payrollComponentsConfig,
  payrollLoansConfig,
  payrollPaymentsConfig,
  payrollPayslipsConfig,
  payrollPeriodsConfig,
  payrollRunsConfig,
  payrollSalaryAssignmentsConfig,
  payrollSalaryStructuresConfig,
} from "@/config/admin-modules";

function DashboardCards() {
  const [stats, setStats] = React.useState<Row | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    payrollAdmin
      .dashboard()
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load payroll dashboard.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <p className="rounded-lg border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger">{error}</p>;
  if (!stats) return <p className="text-sm text-foreground-muted">Loading payroll dashboard…</p>;

  const cards: { label: string; key: string }[] = [
    { label: "Employees with active salary", key: "employees_with_active_salary" },
    { label: "Open periods", key: "open_periods" },
    { label: "Runs", key: "runs" },
    { label: "Pending payments", key: "pending_payments" },
    { label: "Pending loans", key: "pending_loans" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      {cards.map((card) => (
        <div key={card.key} className="rounded-lg border border-border bg-surface px-4 py-3">
          <p className="text-xs text-foreground-muted">{card.label}</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{String(stats[card.key] ?? "—")}</p>
        </div>
      ))}
    </div>
  );
}

function StatutorySettings() {
  const toast = useToast();
  const [country, setCountry] = React.useState("IN");
  const [financialYear, setFinancialYear] = React.useState("");
  const [stateCode, setStateCode] = React.useState("");
  const [rulesText, setRulesText] = React.useState("[]");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    payrollAdmin
      .statutory.get()
      .then((data) => {
        if (cancelled) return;
        const first = Array.isArray(data) ? (data[0] as Row | undefined) : (data as Row | undefined);
        if (first) {
          if (typeof first.country === "string") setCountry(first.country);
          if (typeof first.financial_year === "string") setFinancialYear(first.financial_year);
          if (typeof first.state === "string") setStateCode(first.state);
          if (first.rules) setRulesText(JSON.stringify(first.rules, null, 2));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const save = async () => {
    let rules: unknown;
    try {
      rules = JSON.parse(rulesText);
    } catch {
      toast.error("Rules must be valid JSON.");
      return;
    }
    setBusy(true);
    try {
      await payrollAdmin.statutory.update({
        country: country.trim(),
        financial_year: financialYear.trim(),
        ...(stateCode.trim() ? { state: stateCode.trim() } : {}),
        rules,
      });
      toast.success("Statutory settings saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
      <div>
        <h2 className="font-semibold text-primary">Statutory Settings</h2>
        <p className="text-sm text-foreground-muted">Country rules applied during payroll calculation (PDF #341–342).</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Country</span>
          <Input value={country} onChange={(e) => setCountry(e.target.value)} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Financial Year</span>
          <Input value={financialYear} onChange={(e) => setFinancialYear(e.target.value)} placeholder="2026-27" />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">State (optional)</span>
          <Input value={stateCode} onChange={(e) => setStateCode(e.target.value)} />
        </label>
      </div>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Rules (JSON)</span>
        <textarea
          value={rulesText}
          onChange={(e) => setRulesText(e.target.value)}
          rows={8}
          className="w-full rounded-md border border-border bg-surface px-3 py-2 font-mono text-xs"
        />
      </label>
      <Button onClick={() => void save()} loading={busy}>
        Save statutory settings
      </Button>
    </section>
  );
}

function PayrollReports() {
  const toast = useToast();
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [summary, setSummary] = React.useState<Row | null>(null);
  const [exportRows, setExportRows] = React.useState<Row[]>([]);
  const [busy, setBusy] = React.useState(false);

  const loadSummary = async () => {
    setBusy(true);
    try {
      const data = await payrollAdmin.reports.summary({ from: from || undefined, to: to || undefined });
      setSummary(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Summary failed to load.");
    } finally {
      setBusy(false);
    }
  };

  const loadExport = async () => {
    setBusy(true);
    try {
      const body = await payrollAdmin.reports.exportData();
      setExportRows(pickRows(body));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Export failed to load.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
      <div>
        <h2 className="font-semibold text-primary">Payroll Reports</h2>
        <p className="text-sm text-foreground-muted">Summary totals and run export data (PDF #322–323).</p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="space-y-1.5">
          <span className="text-sm font-medium">From</span>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">To</span>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <Button onClick={() => void loadSummary()} loading={busy}>
          Load summary
        </Button>
        <Button variant="outline" onClick={() => void loadExport()} loading={busy}>
          Load export data
        </Button>
      </div>
      {summary && (
        <div className="grid grid-cols-3 gap-3">
          {(["gross_total", "deduction_total", "net_total"] as const).map((key) => (
            <div key={key} className="rounded-md bg-surface-muted px-3 py-2">
              <p className="text-xs text-foreground-muted">{key.replaceAll("_", " ")}</p>
              <p className="text-lg font-semibold">{String(summary[key] ?? "—")}</p>
            </div>
          ))}
        </div>
      )}
      {exportRows.length > 0 && (
        <pre className="max-h-80 overflow-auto rounded-md bg-surface-muted p-3 text-xs">{JSON.stringify(exportRows, null, 2)}</pre>
      )}
      {summary && exportRows.length === 0 && <p className="text-sm text-foreground-muted">Use “Load export data” to fetch the export payload.</p>}
    </section>
  );
}

export default function PayrollPage() {
  const [tab, setTab] = React.useState("overview");
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Payroll</h1>
          <p className="truncate text-xs text-foreground-muted">Components, structures, runs, loans and payments</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <Tabs
        items={[
          { value: "overview", label: "Overview" },
          { value: "components", label: "Components" },
          { value: "structures", label: "Salary Structures" },
          { value: "assignments", label: "Salary Assignments" },
          { value: "adjustments", label: "Adjustments" },
          { value: "loans", label: "Loans" },
          { value: "payments", label: "Payments" },
          { value: "payslips", label: "Payslips" },
          { value: "periods", label: "Periods" },
          { value: "runs", label: "Runs" },
          { value: "reports", label: "Reports" },
          { value: "statutory", label: "Statutory" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "overview" && <DashboardCards />}
      {tab === "components" && <AdminEntityWorkspace config={payrollComponentsConfig} embedded />}
      {tab === "structures" && <AdminEntityWorkspace config={payrollSalaryStructuresConfig} embedded />}
      {tab === "assignments" && <AdminEntityWorkspace config={payrollSalaryAssignmentsConfig} embedded />}
      {tab === "adjustments" && <AdminEntityWorkspace config={payrollAdjustmentsConfig} embedded />}
      {tab === "loans" && <AdminEntityWorkspace config={payrollLoansConfig} embedded />}
      {tab === "payments" && <AdminEntityWorkspace config={payrollPaymentsConfig} embedded />}
      {tab === "payslips" && <AdminEntityWorkspace config={payrollPayslipsConfig} embedded />}
      {tab === "periods" && <AdminEntityWorkspace config={payrollPeriodsConfig} embedded />}
      {tab === "runs" && <AdminEntityWorkspace config={payrollRunsConfig} embedded />}
      {tab === "reports" && <PayrollReports />}
      {tab === "statutory" && <StatutorySettings />}
    </DashboardLayout>
  );
}
