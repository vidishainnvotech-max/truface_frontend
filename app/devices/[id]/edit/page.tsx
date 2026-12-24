"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/common/EmptyState";
import {
  DeviceForm,
  DevicesPageTitle,
  DevicesHeaderActions,
  DevicesGlobalSearch,
} from "@/components/features/devices";
import { updateDevice, useDevice } from "@/lib/api/devices";
import { deviceToDeviceFormValues } from "@/lib/api/mappers";
import { useToast } from "@/components/ui/Toast";
import type { DeviceFormValues } from "@/types/devices";

function EditDeviceContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { device, loading, notFound, error, reload } = useDevice(params.id);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-muted">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
      </div>
    );
  }

  if (notFound || !device) {
    return (
      <DashboardLayout
        guarded={false}
        breadcrumbs={[{ label: "Devices", href: "/devices" }, { label: "Edit Device" }]}
        header={<DevicesPageTitle title="Edit Device" subtitle="Device not found" />}
        headerActions={<DevicesHeaderActions />}
        width="full"
        className="space-y-5 pb-4"
      >
        <EmptyState
          title="Device not found"
          description={error ?? `No device exists with ID "${params.id}". It may have been removed.`}
          action={
            error ? (
              <Button variant="secondary" onClick={reload}>
                Retry
              </Button>
            ) : (
              <Button leftIcon={<ArrowLeft className="h-4 w-4" />} href="/devices">
                Back to Devices
              </Button>
            )
          }
        />
      </DashboardLayout>
    );
  }

  const handleSubmit = async (values: DeviceFormValues) => {
    await updateDevice(device.id, values);
    toast.success(`Device "${device.name}" updated successfully`);
    router.push(`/devices/${device.id}`);
  };

  return (
    <DashboardLayout
      guarded={false}
      breadcrumbs={[
        { label: "Devices", href: "/devices" },
        { label: device.name, href: `/devices/${device.id}` },
        { label: "Edit" },
      ]}
      header={
        <DevicesPageTitle
          title={`Edit ${device.name}`}
          subtitle="Update hardware assignment, network keys, and operational modes"
        />
      }
      headerActions={<DevicesHeaderActions />}
      width="full"
      className="space-y-5 pb-4"
    >
      <DevicesGlobalSearch />
      <DeviceForm
        mode="edit"
        initialValues={deviceToDeviceFormValues(device)}
        onSubmit={handleSubmit}
        onCancel={() => router.push(`/devices/${device.id}`)}
      />
    </DashboardLayout>
  );
}

export default function EditDevicePage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface-muted">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
        </div>
      }
    >
      <EditDeviceContent />
    </React.Suspense>
  );
}
