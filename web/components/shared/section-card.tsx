import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/surface";
import { cn } from "@/lib/utils";

/** Section heading and its content surface. */
export function SectionCard({
  id,
  title,
  description,
  action,
  children,
  icon: Icon,
  className,
  flush,
  headingLevel = 2,
}: {
  id?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  icon?: LucideIcon;
  className?: string;
  flush?: boolean;
  headingLevel?: 2 | 3;
}) {
  const Title = headingLevel === 3 ? "h3" : "h2";
  return (
    <section id={id} className={cn("scroll-mt-24", className)}>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <Title className="flex items-center gap-2 text-base font-semibold tracking-tight text-foreground md:text-lg">
            {Icon && <Icon size={19} strokeWidth={1.8} aria-hidden="true" className="shrink-0 text-muted-foreground" />}
            {title}
          </Title>
          {description && (
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
          )}
        </div>
        {action}
      </header>
      <Card className="content-surface min-w-0" padding={flush ? 0 : undefined}>
        {children}
      </Card>
    </section>
  );
}
