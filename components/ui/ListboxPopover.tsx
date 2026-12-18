"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SelectOption } from "@/types/ui";

export interface ListboxPopoverProps<V extends string | number = string> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  options: SelectOption<V>[];
  value?: V;
  onSelect: (value: V) => void;
  /** Element that contains both the trigger and this panel (outside-click boundary). */
  containerRef: React.RefObject<HTMLElement | null>;
  listboxId: string;
  /** Extra classes for the panel (e.g. width for compact triggers). */
  className?: string;
}

function nextEnabledIndex<V extends string | number>(options: SelectOption<V>[], from: number, dir: 1 | -1): number {
  let i = from;
  for (let n = 0; n < options.length; n++) {
    i = (i + dir + options.length) % options.length;
    if (!options[i].disabled) return i;
  }
  return from;
}

export function ListboxPopover<V extends string | number = string>({
  open,
  onOpenChange,
  options,
  value,
  onSelect,
  containerRef,
  listboxId,
  className,
}: ListboxPopoverProps<V>) {
  const panelRef = React.useRef<HTMLDivElement>(null);
  const [dropUp, setDropUp] = React.useState(false);
  const selectedIndex = React.useMemo(() => options.findIndex((o) => o.value === value), [options, value]);
  const [activeIndex, setActiveIndex] = React.useState(selectedIndex >= 0 ? selectedIndex : 0);

  // Reset the keyboard-active option whenever the popover opens (render-phase adjustment).
  const [wasOpen, setWasOpen] = React.useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setActiveIndex(selectedIndex >= 0 ? selectedIndex : options.findIndex((o) => !o.disabled));
  }

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) onOpenChange(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, onOpenChange, containerRef]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onOpenChange(false);
        return;
      }
      if (e.key === "Tab") {
        onOpenChange(false);
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => nextEnabledIndex(options, i < 0 ? -1 : i, 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => nextEnabledIndex(options, i < 0 ? options.length : i, -1));
      } else if (e.key === "Home") {
        e.preventDefault();
        setActiveIndex(options.findIndex((o) => !o.disabled));
      } else if (e.key === "End") {
        e.preventDefault();
        let last = -1;
        for (let i = options.length - 1; i >= 0; i--) {
          if (!options[i].disabled) {
            last = i;
            break;
          }
        }
        if (last >= 0) setActiveIndex(last);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const opt = options[activeIndex];
        if (opt && !opt.disabled) {
          onSelect(opt.value);
          onOpenChange(false);
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, activeIndex, options, onSelect, onOpenChange]);

  React.useEffect(() => {
    if (!open || activeIndex < 0) return;
    document.getElementById(`${listboxId}-opt-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex, listboxId]);

  React.useLayoutEffect(() => {
    if (!open || !panelRef.current) return;
    const rect = panelRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    setDropUp(rect.height > 0 && spaceBelow < rect.height + 8 && spaceAbove > spaceBelow);
  }, [open]);

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      role="listbox"
      id={listboxId}
      aria-activedescendant={activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined}
      style={{ ["--dropdown-origin" as string]: dropUp ? "bottom center" : "top center" }}
      className={cn(
        "absolute left-0 z-50 min-w-full overflow-y-auto rounded-md border border-border bg-surface py-1 shadow-elevated scrollbar-thin animate-dropdown-in",
        dropUp ? "bottom-full mb-1.5" : "top-full mt-1.5",
        "max-h-64 w-48",
        className
      )}
    >
      {options.map((o, i) => {
        const isSelected = o.value === value;
        const isActive = i === activeIndex;
        return (
          <div
            key={String(o.value)}
            id={`${listboxId}-opt-${i}`}
            role="option"
            aria-selected={isSelected}
            aria-disabled={o.disabled || undefined}
            onMouseEnter={() => !o.disabled && setActiveIndex(i)}
            onClick={() => {
              if (o.disabled) return;
              onSelect(o.value);
              onOpenChange(false);
            }}
            className={cn(
              "flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm text-left transition-colors",
              o.disabled
                ? "cursor-not-allowed text-foreground-muted"
                : isSelected
                  ? "bg-surface-muted font-semibold text-secondary"
                  : isActive
                    ? "bg-row-highlight text-foreground"
                    : "text-foreground hover:bg-surface-muted"
            )}
          >
            <span className="truncate">{o.label}</span>
            {isSelected && <Check className="h-4 w-4 shrink-0 text-secondary" aria-hidden />}
          </div>
        );
      })}
    </div>
  );
}
