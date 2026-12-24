"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, LogIn, LogOut } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { useToast } from "@/components/ui/Toast";
import {
  AttendancePageTitle,
  AttendanceHeaderActions,
  AttendanceDetailsPanel,
} from "@/components/features/attendance";
import { useAttendanceRecord, checkInAttendance, checkOutAttendance } from "@/lib/api/attendance";
import { getEmployee } from "@/lib/api/employees";
import { apiAttendanceToDetails } from "@/lib/api/mappers";
import { useAuth } from "@/context/auth-context";
import type { Employee } from "@/types/employees";

function AttendanceDetailContent() {
  const params = useParams<{ id: string }>();
  const toast = useToast();
  const { user } = useAuth();
  const envTenant = Number(process.env.NEXT_PUBLIC_TENANT_ID);
  const tenantNumericId =
    user?.tenant_id ?? user?.tenantId ?? (Number.isFinite(envTenant) && envTenant > 0 ? envTenant : null);

  const { record, loading, notFound, error, reload } = useAttendanceRecord(params.id, tenantNumericId);
  const [employee, setEmployee] = React.useState<Employee | null>(null);
  const [punching, setPunching] = React.useState(false);

  React.useEffect(() => {
    if (!record?.employeePublicId) return;
    let cancelled = false;
    getEmployee(record.employeePublicId)
      .then((e) => {
        if (!cancelled) setEmployee(e);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [record?.employeePublicId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-muted">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
      </div>
    );
  }

  if (notFound || !record) {
    return (
      <DashboardLayout
        guarded={false}
        header={<AttendancePageTitle title="Attendance Details" subtitle="Record not found" />}
        headerActions={<AttendanceHeaderActions />}
        width="full"
        className="space-y-5 pb-4"
      >
        <EmptyState
          title="Attendance record not found"
          description={error ?? `No attendance record exists with ID "${params.id}". It may have been removed.`}
          action={
            error ? (
              <Button variant="secondary" onClick={reload}>
                Retry
              </Button>
            ) : (
              <Button leftIcon={<ArrowLeft className="h-4 w-4" />} href="/attendance/records">
                Back to Attendance Records
              </Button>
            )
          }
        />
      </DashboardLayout>
    );
  }

  const punch = async (kind: "in" | "out") => {
    setPunching(true);
    try {
      if (kind === "in") await checkInAttendance(record.employeePublicId, tenantNumericId);
      else await checkOutAttendance(record.employeePublicId, tenantNumericId);
      toast.success(kind === "in" ? "Attendance check-in recorded" : "Attendance check-out recorded");
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to record attendance.");
    } finally {
      setPunching(false);
    }
  };

  const actions = (
    <>
      {!record.checkOutAt && record.checkInAt && (
        <Button
          size="sm"
          variant="secondary"
          leftIcon={<LogOut className="h-3.5 w-3.5" />}
          loading={punching}
          onClick={() => void punch("out")}
        >
          Check Out
        </Button>
      )}
      {!record.checkInAt && (
        <Button
          size="sm"
          leftIcon={<LogIn className="h-3.5 w-3.5" />}
          loading={punching}
          onClick={() => void punch("in")}
        >
          Check In
        </Button>
      )}
    </>
  );

  return (
    <AttendanceDetailsPanel
      details={apiAttendanceToDetails(record, {
        employeeName: employee?.fullName,
        department: employee?.department,
        location: employee?.location,
        employmentType: employee?.employeeType,
      })}
      actions={actions}
    />
  );
}

export default function AttendanceDetailsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface-muted">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
        </div>
      }
    >
      <AttendanceDetailContent />
    </React.Suspense>
  );
}
