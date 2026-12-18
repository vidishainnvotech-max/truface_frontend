"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { fieldBase, fieldSizes } from "./Input";
import { ListboxPopover } from "./ListboxPopover";
import type { SelectOption } from "@/types/ui";
import type { Size } from "@/types/common";

export interface SelectProps<V extends string | number = string>
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onChange" | "value" | "children"> {
  options: SelectOption<V>[];
  value?: V;
  onChange?: (value: V) => void;
  placeholder?: string;
  selectSize?: Size;
  invalid?: boolean;
}

function SelectInner<V extends string | number = string>(
  { options, value, onChange, placeholder, selectSize = "md", invalid, className, ...props }: SelectProps<V>,
  ref: React.ForwardedRef<HTMLButtonElement>
) {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const listboxId = React.useId();
  const selected = options.find((o) => o.value === value);

  return (
    <div ref={containerRef} className="relative w-full">
      {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props -- aria-invalid on button mirrors native select invalid state */}
      <button
        ref={ref}
        type="button"
        aria-invalid={invalid || undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          fieldBase,
          fieldSizes[selectSize],
          "flex cursor-pointer items-center justify-between gap-2 text-left",
          open && "border-secondary",
          className
        )}
        {...props}
      >
        <span className={cn("truncate", !selected && "text-foreground-muted")}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-foreground-muted transition-transform duration-200",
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
        onSelect={(v) => onChange?.(v)}
        containerRef={containerRef}
        listboxId={listboxId}
      />
    </div>
  );
}

export const Select = React.forwardRef(SelectInner) as <V extends string | number = string>(
  props: SelectProps<V> & { ref?: React.ForwardedRef<HTMLButtonElement> }
) => React.ReactElement;
