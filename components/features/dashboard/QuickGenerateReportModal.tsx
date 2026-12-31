"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { DatePicker } from "@/components/ui/DatePicker";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import {
  ModalFieldLabel,
  ModalSectionLabel,
  SegmentedControl,
  QuickModalFooter,
  modalFieldCls,
} from "./quick-modal-ui";
import { attendanceAdmin, employeeReportsAdmin } from "@/lib/api/admin";

const FORM_ID = "quick-generate-report";

const reportTypeOptions = [
  { value: "employees", label: "Employee Report (CSV)" },
  { value: "attendance", label: "Attendance Report (CSV)" },
  { value: "payroll", label: "Payroll Summary" },
];

const statusOptions = [
  { value: "all", label: "All Status" },
  { value: "present", label: "Present" },
  { value: "absent", label: "Absent" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export interface QuickGenerateReportModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Quick report launcher backed by the real export endpoints
 * (PDF #102 attendance export, #360 employee export, #323 payroll summary).
 */
export function QuickGenerateReportModal({ open, onClose }: QuickGenerateReportModalProps) {
  const toast = useToast();
  const router = useRouter();
  const [reportType, setReportType] = React.useState("employees");
  const [fromDate, setFromDate] = React.useState(() => isoDaysAgo(30));
  const [toDate, setToDate] = React.useState(() => todayIso());
  const [status, setStatus] = React.useState("all");
  const [format, setFormat] = React.useState<"csv" | "json">("csv");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (reportType === "payroll") {
      toast.success("Opening payroll reports…");
      onClose();
      router.push("/reports");
      return;
    }
    const statusParam = status === "all" ? undefined : status;
    const url =
      reportType === "employees"
        ? employeeReportsAdmin.exportUrl({
            ...(statusParam ? { status: statusParam } : {}),
            ...(fromDate ? { date_from: fromDate } : {}),
            ...(toDate ? { date_to: toDate } : {}),
          })
        : attendanceAdmin.exportUrl({
            ...(statusParam ? { status: statusParam } : {}),
            ...(fromDate ? { from: fromDate } : {}),
            ...(toDate ? { to: toDate } : {}),
            ...(format === "json" ? { format: "json" } : {}),
          });
    toast.success("Report download started.");
    onClose();
    window.open(url, "_blank");
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={
        <span className="flex items-center gap-2.5">
          <span className="h-4 w-1 rounded-full bg-cta" aria-hidden />
          Quick Generate Report
        </span>
      }
      footer={<QuickModalFooter formId={FORM_ID} actionLabel="Generate Report" />}
    >
      <form id={FORM_ID} onSubmit={onSubmit} className="space-y-6">
        <section>
          <ModalSectionLabel>Report Type &amp; Date</ModalSectionLabel>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <ModalFieldLabel htmlFor="rep-type">Report Type</ModalFieldLabel>
              <Select id="rep-type" options={reportTypeOptions} value={reportType} onChange={setReportType} className={modalFieldCls} />
            </div>
            <div>
              <ModalFieldLabel htmlFor="rep-from">From Date</ModalFieldLabel>
              <DatePicker id="rep-from" value={fromDate} onChange={setFromDate} className={modalFieldCls} />
            </div>
            <div>
              <ModalFieldLabel htmlFor="rep-to">To Date</ModalFieldLabel>
              <DatePicker id="rep-to" value={toDate} onChange={setToDate} className={modalFieldCls} />
            </div>
          </div>
        </section>

        <section>
          <ModalSectionLabel>Filters &amp; Format</ModalSectionLabel>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <ModalFieldLabel htmlFor="rep-status">Status</ModalFieldLabel>
              <Select id="rep-status" options={statusOptions} value={status} onChange={setStatus} className={modalFieldCls} />
            </div>
            <div>
              <ModalFieldLabel>Format</ModalFieldLabel>
              <SegmentedControl
                value={format}
                onChange={setFormat}
                ariaLabel="Export format"
                options={[
                  { value: "csv", label: "CSV" },
                  { value: "json", label: "JSON" },
                ]}
              />
              <p className="mt-2 text-xs text-foreground-muted">
                Employee export is CSV; attendance supports CSV/JSON. Payroll opens the live summary on the Reports page.
              </p>
            </div>
          </div>
        </section>
      </form>
    </Modal>
  );
}
