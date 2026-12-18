import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import type { SecurityStat } from "@/types/security";

export function SecurityStatCard({ stat, className }: { stat: SecurityStat; className?: string }) {
  return (
    <div className={cn("rounded-lg border border-border bg-surface p-4 shadow-card", className)}>
      <p className="text-xs font-medium text-foreground-muted">{stat.label}</p>
      <div className="mt-2">
        <Badge tone={stat.badgeTone} variant="soft">
          {stat.badge}
        </Badge>
      </div>
      <p className="mt-3 text-3xl font-bold tabular-nums text-foreground">{stat.value}</p>
    </div>
  );
}

export function SecurityStatGrid({ stats }: { stats: SecurityStat[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((s) => (
        <SecurityStatCard key={s.label} stat={s} />
      ))}
    </div>
  );
}
