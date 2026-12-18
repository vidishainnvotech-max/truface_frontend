"use client";

import * as React from "react";
import { Bell, CalendarDays, ChevronDown, Search, ShieldCheck } from "lucide-react";
import { Button, IconButton } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";

/** Page title block passed to DashboardLayout `header`. */
export function SettingsPageTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="min-w-0">
      <h1 className="truncate text-lg font-bold leading-tight text-foreground">{title}</h1>
      <p className="truncate text-xs text-foreground-muted">{subtitle}</p>
    </div>
  );
}

/** Admin Mode pill shown in the header on configuration tabs. */
export function AdminModeButton() {
  return (
    <Button variant="outline" size="sm" leftIcon={<ShieldCheck className="h-4 w-4" />}>
      Admin Mode
    </Button>
  );
}

/** Date pill + notifications, shown on Notifications / Admin Profile tabs. */
export function SettingsHeaderActions({ dateLabel = "24 Oct, 2024" }: { dateLabel?: string }) {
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

/** Global ⌘K search bar shown below the tabs on settings pages. */
export function SettingsGlobalSearch() {
  return (
    <Input
      leftIcon={<Search />}
      rightIcon={
        <kbd className="rounded border border-border bg-surface-muted px-1.5 py-0.5 text-[10px] font-semibold text-foreground-muted">
          ⌘ K
        </kbd>
      }
      className="h-11 rounded-lg pl-10 text-sm"
      placeholder="Global Search — employees, locations, reports..."
      aria-label="Global search"
    />
  );
}

/** Field label above a compact settings input. */
export function SettingsField({
  label,
  required,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("block", className)}>
      <span className="mb-1.5 block text-xs font-medium text-foreground-muted">
        {label}
        {required && (
          <span className="ml-0.5 text-danger" aria-hidden>
            *
          </span>
        )}
      </span>
      {children}
    </div>
  );
}

/** Right-aligned save/reset actions at the bottom of a settings card. */
export function SettingsFormActions({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center justify-end gap-2 pt-1">{children}</div>;
}
