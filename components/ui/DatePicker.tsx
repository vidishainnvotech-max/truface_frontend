"use client";

import * as React from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { fieldBase, fieldSizes } from "./Input";

export interface DatePickerProps {
  /** Selected date as `yyyy-MM-dd` (same format as native date inputs). */
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  id?: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  "aria-label"?: string;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function parseDate(v?: string): Date | null {
  if (!v) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

function toDateStr(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatDisplay(v?: string) {
  const d = parseDate(v);
  if (!d) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Select date",
  id,
  disabled,
  invalid,
  className,
  "aria-label": ariaLabel,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [dropUp, setDropUp] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const selected = parseDate(value);

  // The wall clock is unstable during prerender, so read it once after mount.
  const [today, setToday] = React.useState<Date | null>(null);
  const [view, setView] = React.useState(() =>
    selected ? { year: selected.getFullYear(), month: selected.getMonth() } : { year: 1970, month: 0 }
  );

  React.useEffect(() => {
    const now = new Date();
    setToday(now);
    setView((v) => (selected ? v : { year: now.getFullYear(), month: now.getMonth() }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Jump the calendar to the selected month whenever the popover opens (render-phase adjustment).
  const [wasOpen, setWasOpen] = React.useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      const base = parseDate(value) ?? today;
      if (base) setView({ year: base.getFullYear(), month: base.getMonth() });
    }
  }

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Tab") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  React.useLayoutEffect(() => {
    if (!open || !panelRef.current) return;
    const rect = panelRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    setDropUp(rect.height > 0 && spaceBelow < rect.height + 8 && rect.top > spaceBelow);
  }, [open]);

  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  const startOffset = new Date(view.year, view.month, 1).getDay();
  const monthLabel = new Date(view.year, view.month, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const stepMonth = (dir: 1 | -1) =>
    setView((v) => {
      const next = new Date(v.year, v.month + dir, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });

  return (
    <div ref={containerRef} className="relative w-full">
      {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props -- aria-invalid on button mirrors native date input invalid state */}
      <button
        type="button"
        id={id}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          fieldBase,
          fieldSizes.md,
          "flex cursor-pointer items-center justify-between gap-2 text-left",
          open && "border-secondary",
          !value && "text-foreground-muted",
          className
        )}
      >
        <span className="truncate">{formatDisplay(value) || placeholder}</span>
        <CalendarDays className="h-4 w-4 shrink-0 text-foreground-muted" aria-hidden />
      </button>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Choose date"
          style={{ ["--dropdown-origin" as string]: dropUp ? "bottom center" : "top center" }}
          className={cn(
            "absolute left-0 z-50 w-72 rounded-md border border-border bg-surface p-2 shadow-elevated animate-dropdown-in",
            dropUp ? "bottom-full mb-1.5" : "top-full mt-1.5"
          )}
        >
          <div className="flex items-center justify-between px-1 pb-2">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              aria-label="Previous month"
              className="rounded-md p-1.5 text-foreground-secondary transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:focus-ring"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </button>
            <span className="text-sm font-semibold text-foreground">{monthLabel}</span>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              aria-label="Next month"
              className="rounded-md p-1.5 text-foreground-secondary transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:focus-ring"
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </div>

          <div className="grid grid-cols-7 pb-1">
            {WEEKDAYS.map((d) => (
              <div key={d} className="text-center text-[10px] font-bold uppercase tracking-wider text-foreground-muted">
                {d[0]}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-0.5">
            {Array.from({ length: startOffset }, (_, i) => (
              <div key={`blank-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1;
              const date = new Date(view.year, view.month, day);
              const str = toDateStr(date);
              const isSelected = value === str;
              const isToday =
                today !== null &&
                day === today.getDate() &&
                view.month === today.getMonth() &&
                view.year === today.getFullYear();
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    onChange?.(str);
                    setOpen(false);
                  }}
                  aria-pressed={isSelected}
                  className={cn(
                    "mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs transition-colors focus-visible:focus-ring",
                    isSelected
                      ? "bg-primary font-semibold text-white hover:bg-primary-hover"
                      : isToday
                        ? "bg-surface-muted font-semibold text-cta hover:bg-row-highlight"
                        : "text-foreground hover:bg-surface-muted"
                  )}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
