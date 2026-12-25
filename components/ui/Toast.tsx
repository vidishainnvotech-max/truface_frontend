"use client";

import * as React from "react";
import { Toaster, toast as hotToast, type Toast } from "react-hot-toast";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastTone = "success" | "error" | "info" | "warning";

export interface ToastOptions {
  tone?: ToastTone;
  duration?: number;
}

export interface ToastApi {
  success: (message: string, options?: ToastOptions) => void;
  error: (message: string, options?: ToastOptions) => void;
  info: (message: string, options?: ToastOptions) => void;
  warning: (message: string, options?: ToastOptions) => void;
}

const toneStyles: Record<ToastTone, { card: string; icon: string; Icon: typeof Info }> = {
  success: { card: "border-success/40 bg-success-bg", icon: "text-success", Icon: CheckCircle2 },
  error: { card: "border-danger/40 bg-danger-bg", icon: "text-danger", Icon: AlertCircle },
  info: { card: "border-secondary/40 bg-info-bg", icon: "text-secondary", Icon: Info },
  warning: { card: "border-warning/40 bg-warning-bg", icon: "text-warning", Icon: AlertTriangle },
};

function showToast(message: string, tone: ToastTone, duration = 3500) {
  const { card, icon, Icon } = toneStyles[tone];
  return hotToast.custom(
    (t: Toast) => (
      <div
        role="status"
        className={cn(
          "flex w-full max-w-md items-start gap-3 rounded-lg border px-4 py-3 shadow-elevated transition-opacity duration-200",
          t.visible ? "animate-toast-in" : "pointer-events-none opacity-0",
          card
        )}
      >
        <Icon className={cn("mt-0.5 h-4.5 w-4.5 shrink-0", icon)} aria-hidden />
        <p className="flex-1 text-sm font-medium text-foreground">{message}</p>
        <button
          type="button"
          aria-label="Dismiss notification"
          onClick={() => hotToast.dismiss(t.id)}
          className="shrink-0 rounded p-0.5 text-foreground-muted transition-colors hover:text-foreground focus-visible:focus-ring"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    ),
    { duration }
  );
}

export function ToastProvider({ children }: React.PropsWithChildren) {
  return (
    <>
      {children}
      <Toaster position="top-center" gutter={10} containerClassName="!top-4" />
    </>
  );
}

export function useToast(): ToastApi {
  return React.useMemo<ToastApi>(
    () => ({
      success: (message: string, options?: ToastOptions) =>
        void showToast(message, options?.tone ?? "success", options?.duration),
      error: (message: string, options?: ToastOptions) =>
        void showToast(message, options?.tone ?? "error", options?.duration),
      info: (message: string, options?: ToastOptions) =>
        void showToast(message, options?.tone ?? "info", options?.duration),
      warning: (message: string, options?: ToastOptions) =>
        void showToast(message, options?.tone ?? "warning", options?.duration),
    }),
    []
  );
}
