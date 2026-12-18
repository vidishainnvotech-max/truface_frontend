"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { ListboxPopover } from "@/components/ui/ListboxPopover";
import type { SelectOption } from "@/types/ui";

export interface FilterSelectProps<V extends string = string> {
  /** Prefix shown before the value, e.g. "Status". */
  label: string;
  value: V;
  options: SelectOption<V>[];
  onChange: (value: V) => void;
  /** Option value that means "no filter" (rendered as "All"). Default "all". */
  allValue?: V;
  className?: string;
}

/** Compact inline filter: "Status: All ▾" — used in table toolbars. */
export function FilterSelect<V extends string = string>({
  label,
  value,
  options,
  onChange,
  allValue = "all" as V,
  className,
}: FilterSelectProps<V>) {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const listboxId = React.useId();
  const active = value !== allValue;
  const selectedLabel = options.find((o) => o.value === value)?.label ?? "All";

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={label}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "relative inline-flex h-8 cursor-pointer items-center rounded-md border bg-surface pl-3 pr-8 text-xs transition-colors",
          active
            ? "border-secondary text-secondary hover:border-secondary-hover"
            : "border-border text-foreground-secondary hover:border-border-strong",
          open && "border-secondary",
          className
        )}
      >
        <span className="pointer-events-none whitespace-nowrap">
          {label}: <span className="font-semibold text-foreground">{selectedLabel}</span>
        </span>
        <ChevronDown
          className={cn(
            "pointer-events-none absolute right-2.5 h-3.5 w-3.5 transition-transform duration-200",
            open && "rotate-180"
          )}
          aria-hidden
        />
      </button>
      <ListboxPopover
        open={open}
        onOpenChange={setOpen}
        options={options}
        value={value}
        onSelect={(v) => onChange(v)}
        containerRef={containerRef}
        listboxId={listboxId}
      />
    </div>
  );
}
