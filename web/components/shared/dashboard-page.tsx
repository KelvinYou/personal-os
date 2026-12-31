import type { ReactNode } from "react";
import { Heading } from "@/components/ui/surface";
import { Text } from "@/components/ui/surface";
import { cn } from "@/lib/utils";

export function DashboardPage({ children, className, busy }: {
  children: ReactNode;
  className?: string;
  busy?: boolean;
}) {
  return <main id="main-content" tabIndex={-1} aria-busy={busy} className={cn("dashboard-page", className)}>{children}</main>;
}

export function DashboardHeader({ title, description, actions, className }: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("dashboard-header", className)}>
      <hgroup>
        <Heading level={1} className="dashboard-title">{title}</Heading>
        {description && <Text as="p" color="secondary">{description}</Text>}
      </hgroup>
      {actions}
    </header>
  );
}
