import { cn } from "@/lib/utils";
import type { Tone } from "@/types/common";

const toneText: Record<Tone, string> = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-secondary",
  neutral: "text-foreground-muted",
  primary: "text-primary",
  accent: "text-accent",
};

export interface ReportStat {
  label: string;
  value: string;
  /** Small colored caption on the top-right of the card. */
  tag?: string;
  tagTone?: Tone;
  /** Optional color for the big value itself. */
  valueTone?: Tone;
}

export function ReportStatCard({ stat, className }: { stat: ReportStat; className?: string }) {
  return (
    <div className={cn("rounded-lg border border-border bg-surface p-4 shadow-card", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-foreground-muted">{stat.label}</p>
        {stat.tag && (
          <span className={cn("shrink-0 text-[11px] font-semibold", toneText[stat.tagTone ?? "neutral"])}>
            {stat.tag}
          </span>
        )}
      </div>
      <p
        className={cn(
          "mt-2 text-[22px] font-bold leading-tight tabular-nums",
          stat.valueTone ? toneText[stat.valueTone] : "text-foreground"
        )}
      >
        {stat.value}
      </p>
    </div>
  );
}

export function ReportStatGrid({
  stats,
  cols = 4,
  className,
}: {
  stats: ReportStat[];
  cols?: 3 | 4;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2",
        cols === 4 ? "xl:grid-cols-4" : "xl:grid-cols-3",
        className
      )}
    >
      {stats.map((s) => (
        <ReportStatCard key={s.label} stat={s} />
      ))}
    </div>
  );
}
