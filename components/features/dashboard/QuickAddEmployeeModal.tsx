"use client";

import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { EmployeeForm } from "@/components/features/employees";
import { createEmployee } from "@/lib/api/employees";
import { ModalFieldLabel, modalFieldCls } from "./quick-modal-ui";
import type { EmployeeFormValues } from "@/types/employees";

export interface QuickAddEmployeeModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Dashboard quick-add reuses the exact employee creation form (same fields,
 * validation, defaults — including inactive status — and API submit) as
 * /employees/new, so both paths behave identically. The read-only Employee
 * ID code field is kept above the form.
 */
export function QuickAddEmployeeModal({ open, onClose }: QuickAddEmployeeModalProps) {
  const router = useRouter();

  const handleSubmit = async (values: EmployeeFormValues) => {
    await createEmployee(values);
    router.refresh();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={
        <span className="flex items-center gap-2.5">
          <span className="h-4 w-1 rounded-full bg-cta" aria-hidden />
          Quick Add Employee
        </span>
      }
    >
      <div className="space-y-5">
        <div className="max-w-sm">
          <ModalFieldLabel htmlFor="quick-emp-id">Employee ID</ModalFieldLabel>
          <Input
            id="quick-emp-id"
            value="Auto-generated (e.g. TF-2024-0991)"
            readOnly
            disabled
            className={`${modalFieldCls} bg-surface-muted text-foreground-muted`}
          />
        </div>
        <EmployeeForm mode="create" onSubmit={handleSubmit} onCancel={onClose} />
      </div>
    </Modal>
  );
}
