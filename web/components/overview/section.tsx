import type { ReactNode } from "react";
import { Heading } from "@/components/ui/surface";
import { Button } from "@/components/ui/action";

export function OverviewSection({ id, title, href, linkLabel, children }: {
  id: string; title: string; href?: string; linkLabel?: string; children: ReactNode;
}) {
  return <section id={id} aria-labelledby={`${id}-title`} className="overview-section">
    <header className="overview-section-header">
      <Heading level={2} id={`${id}-title`}>{title}</Heading>
      {href && linkLabel && <Button href={href} variant="secondary" label={linkLabel} />}
    </header>
    {children}
  </section>;
}

export function OverviewNote({ children }: { children: ReactNode }) {
  return <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>;
}
