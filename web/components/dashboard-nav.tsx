"use client";

import { WalletCards, Activity, Workflow, Moon, Sun, FlaskConical, Box, House, SquareKanban, Megaphone, type LucideIcon } from "lucide-react";
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import { NavIcon } from "@astryxdesign/core/NavIcon";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useColorMode } from "@/app/providers";

type NavLink = { href: string; label: string; icon: LucideIcon; match: (path: string) => boolean };

/** Grouped by what each space is for; the order inside a group is the order of use. */
const SECTIONS: { title: string; links: NavLink[] }[] = [
  { title: "Spaces", links: [
    { href: "/", label: "Office", icon: Box, match: p => p === "/" || p.startsWith("/office") },
    { href: "/board", label: "Agent board", icon: SquareKanban, match: p => p.startsWith("/board") },
    { href: "/home-design", label: "Home", icon: House, match: p => p.startsWith("/home-design") },
  ] },
  { title: "Money", links: [
    { href: "/finance", label: "Finance", icon: WalletCards, match: p => p.startsWith("/finance") },
  ] },
  { title: "Publishing", links: [
    { href: "/social", label: "Social accounts", icon: Megaphone, match: p => p.startsWith("/social") },
  ] },
  { title: "Agents", links: [
    { href: "/eval-rollup", label: "Agent signals", icon: Activity, match: p => p.startsWith("/eval-rollup") },
    { href: "/skill-regressions", label: "Skill evals", icon: FlaskConical, match: p => p.startsWith("/skill-regressions") },
    { href: "/flows", label: "Flows", icon: Workflow, match: p => p.startsWith("/flows") },
  ] },
];

const COLLAPSE_KEY = "os-sidenav-collapsed";
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** ISO-8601 week number: the cadence every weekly review (W##) runs on. */
export function isoWeek(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function DashboardNav() {
  const path = usePathname() ?? "/";
  const { mode, toggle } = useColorMode();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [today, setToday] = useState<string>();

  // Read the clock and the saved rail state after mount so server and client markup agree.
  useEffect(() => {
    const now = new Date();
    setToday(`Week ${isoWeek(now)}, ${WEEKDAYS[now.getDay()]}`);
    let saved: string | null = null;
    try { saved = localStorage.getItem(COLLAPSE_KEY); } catch {}
    setIsCollapsed(saved == null ? matchMedia("(max-width: 760px)").matches : saved === "true");
  }, []);

  // On phones the expanded rail is a drawer over the page: arriving on a page closes it.
  useEffect(() => {
    if (matchMedia("(max-width: 760px)").matches) setIsCollapsed(true);
  }, [path]);

  const onCollapsedChange = useCallback((next: boolean) => {
    setIsCollapsed(next);
    try { localStorage.setItem(COLLAPSE_KEY, String(next)); } catch {}
  }, []);

  const ThemeIcon = mode === "dark" ? Sun : Moon;
  return (
    <aside className="os-rail" data-collapsed={isCollapsed}>
      <SideNav
        collapsible={{ isCollapsed, onCollapsedChange, buttonLabel: isCollapsed ? "Expand sidebar" : "Collapse sidebar" }}
        header={
          <SideNavHeading
            heading="Personal OS"
            headingHref="/"
            subheading={today}
            icon={<NavIcon icon={<Box size={16} aria-hidden="true" />} />}
          />
        }
        footer={
          <SideNavSection title="Appearance" isHeaderHidden>
            <SideNavItem
              label={mode === "dark" ? "Light appearance" : "Dark appearance"}
              icon={<ThemeIcon size={18} aria-hidden="true" />}
              onClick={toggle}
            />
          </SideNavSection>
        }
      >
        {SECTIONS.map(section => (
          <SideNavSection key={section.title} title={section.title}>
            {section.links.map(link => (
              <SideNavItem
                key={link.href}
                label={link.label}
                href={link.href}
                icon={<link.icon size={18} aria-hidden="true" />}
                isSelected={link.match(path)}
              />
            ))}
          </SideNavSection>
        ))}
      </SideNav>
    </aside>
  );
}
