import type { LucideIcon } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { cn } from "@/lib/utils";

export function Stat({
  label,
  value,
  hint,
  accent,
  icon: Icon,
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  accent?: "up" | "down" | "muted";
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <Card className={cn("finance-stat min-w-0 [overflow-wrap:anywhere] flex flex-col gap-2", className)}>
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">{Icon && <Icon size={16} strokeWidth={1.8} aria-hidden="true" className="shrink-0" />}{label}</div>
      <div
        className={cn(
          "num text-2xl font-semibold leading-tight tracking-tight text-foreground",
          accent === "up" && "text-ok",
          accent === "down" && "text-critical",
          accent === "muted" && "text-muted-foreground",
        )}
      >
        {value}
      </div>
      {hint && (
        <div className="text-xs leading-relaxed text-muted-foreground">{hint}</div>
      )}
    </Card>
  );
}
