import { CircleCheck, TriangleAlert, CircleAlert, type LucideIcon } from "lucide-react";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import type { Severity } from "@/lib/report";

const ICONS: Record<Severity, LucideIcon> = {
  OK: CircleCheck,
  Warning: TriangleAlert,
  Critical: CircleAlert,
};
const VARIANTS: Record<Severity, BadgeVariant> = { OK: "success", Warning: "warning", Critical: "error" };

/**
 * Astryx Badge for a [Status: OK/Warning/Critical] pill. Status colour never
 * travels alone — every badge ships an icon and the word, so the state survives
 * colour-blindness, greyscale print and forced-colors.
 */
export function StatusBadge({
  severity,
  children,
  className,
}: {
  severity: Severity;
  children?: React.ReactNode;
  className?: string;
}) {
  const Icon = ICONS[severity];
  return (
    <Badge
      variant={VARIANTS[severity]}
      className={className}
      icon={<Icon aria-hidden="true" size={13} strokeWidth={1.8} />}
      label={children ?? severity}
    />
  );
}
