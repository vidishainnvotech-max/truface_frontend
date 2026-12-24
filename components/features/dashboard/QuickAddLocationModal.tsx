"use client";

import { Modal } from "@/components/ui/Modal";
import { LocationForm } from "@/components/features/locations";

export interface QuickAddLocationModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Dashboard quick-add reuses the exact location creation form (same fields,
 * validation and defaults) as /locations/new, including its current mock
 * submit behaviour — submit closes the modal instead of navigating away.
 */
export function QuickAddLocationModal({ open, onClose }: QuickAddLocationModalProps) {
  const handleSubmit = async () => {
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
          Quick Add Location
        </span>
      }
    >
      <LocationForm mode="create" onSubmit={handleSubmit} onCancel={onClose} />
    </Modal>
  );
}
