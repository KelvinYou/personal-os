"use client";

import { Activity, Box, ChevronDown, FlaskConical, Gamepad2, HeartPulse, House, LayoutGrid, Megaphone, Menu, Moon, SquareKanban, Sun, WalletCards, Workflow, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useColorMode } from "@/app/providers";
import { Button, IconButton } from "@/components/ui/action";
import { Modal } from "@/components/ui/dialog";

const groups = [
  { title: "Workspace", links: [
    { href: "/", label: "Overview", icon: LayoutGrid },
    { href: "/board", label: "Agent board", icon: SquareKanban },
    { href: "/finance", label: "Finance", icon: WalletCards },
    { href: "/health", label: "Health & daily life", icon: HeartPulse },
    { href: "/social", label: "Social accounts", icon: Megaphone },
    { href: "/game-script", label: "Game Script", icon: Gamepad2 },
  ] },
  { title: "Spaces", links: [
    { href: "/office", label: "3D Office", icon: Box },
    { href: "/home-design", label: "Home design", icon: House },
  ] },
];
const diagnostics = [
  { href: "/eval-rollup", label: "Agent signals", icon: Activity },
  { href: "/skill-regressions", label: "Skill evals", icon: FlaskConical },
  { href: "/flows", label: "Flows", icon: Workflow },
];

function Navigation({ onNavigate, mobile = false }: { onNavigate?: () => void; mobile?: boolean }) {
  const path = usePathname() ?? "/";
  const { mode, toggle } = useColorMode();
  const ThemeIcon = mode === "dark" ? Sun : Moon;
  const matches = (href: string) => path === href || (href !== "/" && path.startsWith(href + "/"));
  const diagnosticPage = diagnostics.some(link => matches(link.href));
  const item = ({ href, label, icon: Icon }: (typeof diagnostics)[number]) => (
    <li key={href}><Link href={href} aria-current={matches(href) ? "page" : undefined} onClick={onNavigate}>
      <Icon size={17} aria-hidden="true" />{label}
    </Link></li>
  );

  return <nav className="os-navigation" aria-label="Side navigation">
    {!mobile && <p className="os-brand"><Box size={19} aria-hidden="true" />Personal OS</p>}
    <div className="os-nav-groups">
      {groups.map(({ title, links }) => (
        <section key={title} aria-label={title}>
          <p className="os-nav-label">{title}</p>
          <ul>{links.map(item)}</ul>
        </section>
      ))}
      <details key={String(diagnosticPage)} open={diagnosticPage}>
        <summary><Activity size={17} aria-hidden="true" />Diagnostics<ChevronDown className="os-nav-chevron" size={15} aria-hidden="true" /></summary>
        <ul>{diagnostics.map(item)}</ul>
      </details>
    </div>
    <Button className="os-theme-button" variant="ghost" label={mode === "dark" ? "Light appearance" : "Dark appearance"}
      icon={<ThemeIcon size={17} aria-hidden="true" />} onClick={toggle} />
  </nav>;
}

export function DashboardNav() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const desktop = matchMedia("(min-width: 761px)");
    const closeOnDesktop = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [open]);

  return <>
    <aside className="os-rail"><Navigation /></aside>
    <header className="os-mobile-bar">
      <Link href="/" className="os-brand"><Box size={18} aria-hidden="true" />Personal OS</Link>
      <Button label="Menu" variant="ghost" icon={<Menu size={19} aria-hidden="true" />}
        aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} />
      <Modal open={open} onClose={() => setOpen(false)} label="Navigation" className="ui-modal os-nav-modal">
        <header><h2>Navigation</h2><IconButton variant="ghost" label="Close navigation"
          icon={<X size={18} aria-hidden="true" />} onClick={() => setOpen(false)} /></header>
        <Navigation mobile onNavigate={() => setOpen(false)} />
      </Modal>
    </header>
  </>;
}
