import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant = "neutral" | "info" | "success" | "warning" | "error";

export function Badge({ label, icon, variant = "neutral", className }: {
  label: ReactNode; icon?: ReactNode; variant?: BadgeVariant; className?: string;
}) {
  return <span className={cn("ui-badge", className)} data-status={variant}>{icon}{label}</span>;
}

export function Card({ className, padding, style, ...props }: ComponentPropsWithoutRef<"div"> & { padding?: number }) {
  return <div {...props} className={cn("ui-card", className)}
    style={padding === undefined ? style : { padding: `${padding * .25}rem`, ...style }} />;
}

export function Banner({ title, description, status, className, endContent, children }: {
  title: ReactNode; description?: ReactNode; status: BadgeVariant; className?: string;
  endContent?: ReactNode; children?: ReactNode; collapsible?: boolean;
}) {
  return <div className={cn("ui-banner", className)} data-status={status}>
    <div className="ui-banner-title">{title}</div>
    {description && <div className="ui-banner-description">{description}</div>}
    {children}
    {endContent}
  </div>;
}

type HeadingTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
export function Heading({ level, ...props }: ComponentPropsWithoutRef<"h1"> & { level: 1 | 2 | 3 | 4 | 5 | 6 }) {
  const Tag = `h${level}` as HeadingTag;
  return <Tag {...props} className={cn("ui-heading", props.className)} />;
}

export function Text({ as: Tag = "span", color, type, className, ...props }: ComponentPropsWithoutRef<"span"> & {
  as?: "span" | "p"; color?: "secondary"; type?: "supporting";
}) {
  return <Tag className={cn(color === "secondary" && "text-muted-foreground", type === "supporting" && "text-sm", className)} {...props} />;
}

export function HStack({ gap = 2, align, wrap, className, style, ...props }: ComponentPropsWithoutRef<"div"> & {
  gap?: number; align?: CSSProperties["alignItems"]; wrap?: CSSProperties["flexWrap"];
}) {
  return <div className={cn("flex", className)} style={{ gap: `${gap * .25}rem`, alignItems: align, flexWrap: wrap, ...style }} {...props} />;
}

export function Spinner({ size }: { size?: "sm" }) {
  return <span aria-hidden="true" className="ui-spinner" data-size={size} />;
}
