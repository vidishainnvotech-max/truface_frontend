"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import { companyPoliciesAdmin, referenceOptions } from "@/lib/api/admin";

/**
 * Company policies (PDF #128–135): read, validate, save/review, simulate,
 * upload/download/acknowledge documents and read revisions. All endpoints
 * are scoped with `?company_id=` — the numeric company id is taken from the
 * companies reference lookup (`id`) since these endpoints expect `company_id`.
 */
export default function CompanyPoliciesPage() {
  const toast = useToast();
  const [companies, setCompanies] = React.useState<{ value: string; label: string }[]>([]);
  const [companyId, setCompanyId] = React.useState("");
  const [policiesText, setPoliciesText] = React.useState("[]");
  const [base, setBase] = React.useState("0");
  const [reason, setReason] = React.useState("");
  const [action, setAction] = React.useState("draft");
  const [rawResult, setRawResult] = React.useState<unknown>(null);
  const [busy, setBusy] = React.useState(false);

  const [docTitle, setDocTitle] = React.useState("");
  const [docFile, setDocFile] = React.useState<File | undefined>(undefined);
  const [docId, setDocId] = React.useState("");
  const [versionId, setVersionId] = React.useState("");

  const [simDate, setSimDate] = React.useState("");
  const [simEmployee, setSimEmployee] = React.useState("");
  const [simLate, setSimLate] = React.useState("8");
  const [simWorked, setSimWorked] = React.useState("480");
  const [simClosed, setSimClosed] = React.useState("1");
  const [simNight, setSimNight] = React.useState("0");

  React.useEffect(() => {
    referenceOptions("companies")
      .then((opts) =>
        setCompanies(
          opts.map((o) => ({
            value: String(o.raw.id ?? o.value),
            label: o.label,
          }))
        )
      )
      .catch(() => setCompanies([]));
  }, []);

  const parsePolicies = (): unknown => {
    try {
      return JSON.parse(policiesText) as unknown;
    } catch {
      toast.error("Policies must be valid JSON.");
      throw new Error("invalid-json");
    }
  };

  const requireCompany = (): string => {
    if (!companyId) {
      toast.error("Select a company first.");
      throw new Error("no-company");
    }
    return companyId;
  };

  const readPolicies = async () => {
    try {
      const company = requireCompany();
      setBusy(true);
      const data = await companyPoliciesAdmin.read(company);
      setRawResult(data);
      const policies = (data as { policies?: unknown }).policies;
      if (policies !== undefined) setPoliciesText(JSON.stringify(policies, null, 2));
      const revision = (data as Record<string, unknown>).id ?? (data as Record<string, unknown>).base;
      if (typeof revision === "number") setBase(String(revision));
      toast.success("Policies loaded.");
    } catch (err) {
      if (err instanceof Error && err.message !== "invalid-json" && err.message !== "no-company") {
        toast.error(err.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const validatePolicies = async () => {
    try {
      const company = requireCompany();
      const policies = parsePolicies();
      setBusy(true);
      const data = await companyPoliciesAdmin.validate(company, { policies });
      setRawResult(data);
      toast.success("Policy draft validated.");
    } catch (err) {
      if (err instanceof Error && err.message !== "invalid-json" && err.message !== "no-company") toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const savePolicies = async () => {
    try {
      const company = requireCompany();
      const policies = parsePolicies();
      setBusy(true);
      const data = await companyPoliciesAdmin.save(company, {
        base: Number(base || 0),
        reason: reason.trim(),
        action,
        policies,
      });
      setRawResult(data);
      toast.success("Policies saved.");
    } catch (err) {
      if (err instanceof Error && err.message !== "invalid-json" && err.message !== "no-company") toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const simulate = async () => {
    try {
      const company = requireCompany();
      const policies = parsePolicies();
      setBusy(true);
      const data = await companyPoliciesAdmin.simulate(company, {
        date: simDate,
        employee: Number(simEmployee || 0),
        inputs: {
          late: Number(simLate || 0),
          worked: Number(simWorked || 0),
          closed: Number(simClosed || 0),
          night: Number(simNight || 0),
        },
        policies,
      });
      setRawResult(data);
    } catch (err) {
      if (err instanceof Error && err.message !== "invalid-json" && err.message !== "no-company") toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const uploadDocument = async () => {
    try {
      const company = requireCompany();
      if (!docFile) {
        toast.error("Choose a document file first.");
        return;
      }
      setBusy(true);
      const formData = new FormData();
      formData.append("title", docTitle.trim() || "Employee handbook");
      formData.append("file", docFile);
      const data = await companyPoliciesAdmin.uploadDocument(company, formData);
      setRawResult(data);
      const id = (data as { id?: unknown }).id;
      if (typeof id === "number" || typeof id === "string") setDocId(String(id));
      toast.success("Policy document uploaded.");
    } catch (err) {
      if (err instanceof Error && err.message !== "no-company") toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const acknowledgeDocument = async () => {
    try {
      const company = requireCompany();
      if (!docId.trim()) {
        toast.error("Enter a document id.");
        return;
      }
      setBusy(true);
      const data = await companyPoliciesAdmin.acknowledgeDocument(docId.trim(), company);
      setRawResult(data);
      toast.success("Document acknowledged.");
    } catch (err) {
      if (err instanceof Error && err.message !== "no-company") toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const loadVersion = async () => {
    try {
      const company = requireCompany();
      if (!versionId.trim()) {
        toast.error("Enter a version id.");
        return;
      }
      setBusy(true);
      const data = await companyPoliciesAdmin.getVersion(versionId.trim(), company);
      setRawResult(data);
      const policies = (data as { policies?: unknown }).policies;
      if (policies !== undefined) setPoliciesText(JSON.stringify(policies, null, 2));
    } catch (err) {
      if (err instanceof Error && err.message !== "no-company") toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Company Policies</h1>
          <p className="truncate text-xs text-foreground-muted">Attendance rules, documents and revisions per company</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Company *</span>
            <Select options={companies} value={companyId} onChange={setCompanyId} placeholder="Select company" />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Base Revision</span>
            <Input type="number" value={base} onChange={(e) => setBase(e.target.value)} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Action</span>
            <Select
              options={[
                { value: "draft", label: "Draft" },
                { value: "review", label: "Submit for review" },
                { value: "publish", label: "Publish" },
              ]}
              value={action}
              onChange={setAction}
            />
          </label>
        </div>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Reason</span>
          <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Schedule change" />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Policies (JSON)</span>
          <textarea
            value={policiesText}
            onChange={(e) => setPoliciesText(e.target.value)}
            rows={10}
            className="w-full rounded-md border border-border bg-surface px-3 py-2 font-mono text-xs"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => void readPolicies()} loading={busy}>
            Load policies
          </Button>
          <Button variant="outline" onClick={() => void validatePolicies()} loading={busy}>
            Validate draft
          </Button>
          <Button onClick={() => void savePolicies()} loading={busy}>
            Save / submit policies
          </Button>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
        <h2 className="font-semibold text-primary">Simulate attendance rules</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Date</span>
            <Input type="date" value={simDate} onChange={(e) => setSimDate(e.target.value)} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Employee ID</span>
            <Input type="number" value={simEmployee} onChange={(e) => setSimEmployee(e.target.value)} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Late (min)</span>
            <Input type="number" value={simLate} onChange={(e) => setSimLate(e.target.value)} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Worked (min)</span>
            <Input type="number" value={simWorked} onChange={(e) => setSimWorked(e.target.value)} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Closed</span>
            <Input type="number" value={simClosed} onChange={(e) => setSimClosed(e.target.value)} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Night</span>
            <Input type="number" value={simNight} onChange={(e) => setSimNight(e.target.value)} />
          </label>
        </div>
        <Button variant="outline" onClick={() => void simulate()} loading={busy}>
          Run simulation
        </Button>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-4 rounded-lg border border-border bg-surface p-4">
          <h2 className="font-semibold text-primary">Policy documents</h2>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Title</span>
            <Input value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder="Employee handbook" />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">File</span>
            <Input type="file" onChange={(e) => setDocFile(e.target.files?.[0])} />
          </label>
          <Button onClick={() => void uploadDocument()} loading={busy}>
            Upload document
          </Button>
          <div className="flex flex-wrap items-end gap-2 border-t border-border pt-3">
            <label className="space-y-1.5">
              <span className="text-sm font-medium">Document ID</span>
              <Input type="number" value={docId} onChange={(e) => setDocId(e.target.value)} className="w-32" />
            </label>
            {companyId && docId.trim() && (
              <Button variant="outline" href={companyPoliciesAdmin.downloadDocumentUrl(docId.trim(), companyId)}>
                Download PDF
              </Button>
            )}
            <Button variant="outline" onClick={() => void acknowledgeDocument()} loading={busy}>
              Acknowledge
            </Button>
          </div>
        </div>
        <div className="space-y-4 rounded-lg border border-border bg-surface p-4">
          <h2 className="font-semibold text-primary">Policy revisions</h2>
          <div className="flex flex-wrap items-end gap-2">
            <label className="space-y-1.5">
              <span className="text-sm font-medium">Version ID</span>
              <Input type="number" value={versionId} onChange={(e) => setVersionId(e.target.value)} className="w-36" />
            </label>
            <Button variant="outline" onClick={() => void loadVersion()} loading={busy}>
              Load revision
            </Button>
          </div>
          <p className="text-sm text-foreground-muted">
            Loading a revision replaces the Policies JSON above so you can diff or restore it.
          </p>
        </div>
      </section>

      {rawResult !== null && (
        <section className="rounded-lg border border-border bg-surface p-4">
          <h2 className="mb-2 font-semibold text-primary">Result</h2>
          <pre className="max-h-80 overflow-auto rounded-md bg-surface-muted p-3 text-xs">
            {JSON.stringify(rawResult, null, 2)}
          </pre>
        </section>
      )}
    </DashboardLayout>
  );
}
