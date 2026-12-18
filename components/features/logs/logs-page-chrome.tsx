"use client";

import * as React from "react";
import { Bell, CalendarDays, ChevronDown } from "lucide-react";
import { IconButton } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

/** Page title block passed to DashboardLayout `header`. */
export function LogsPageTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="min-w-0">
      <h1 className="truncate text-lg font-bold leading-tight text-foreground">{title}</h1>
      <p className="truncate text-xs text-foreground-muted">{subtitle}</p>
    </div>
  );
}

/** Date pill + notifications, matching the logs header actions. */
export function LogsHeaderActions({ dateLabel = "Today, 24 Oct, 2024" }: { dateLabel?: string }) {
  return (
    <>
      <button
        type="button"
        className="hidden h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground-secondary transition-colors hover:bg-surface-muted sm:inline-flex"
      >
        <CalendarDays className="h-4 w-4 text-cta" />
        {dateLabel}
        <ChevronDown className="h-3.5 w-3.5 text-foreground-muted" />
      </button>
      <span className="relative">
        <IconButton label="Notifications" variant="ghost" className="border border-border bg-surface">
          <Bell className="h-[18px] w-[18px] text-foreground-secondary" />
        </IconButton>
        <span className="pointer-events-none absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-danger ring-2 ring-surface" />
      </span>
    </>
  );
}

/** Uppercase micro-label above a compact log filter control. */
export function LogFilterField({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("block", className)}>
      <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.12em] text-foreground-muted">
        {label}
      </span>
      {children}
    </div>
  );
}
