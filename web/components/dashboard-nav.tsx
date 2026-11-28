"use client";

import { WalletCards, Activity, Workflow, Moon, Sun, FlaskConical, Box, House, Images } from "lucide-react";
import { IconButton } from "@astryxdesign/core/IconButton";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useColorMode } from "@/app/providers";

export function DashboardNav() {
  const path = usePathname();
  const { mode, toggle } = useColorMode();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY >= 12);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);
  return (
    <nav className="dashboard-nav" aria-label="Main navigation" data-scrolled={scrolled}>
      <Link href="/" className="nav-brand">Personal OS<span>Local workspace</span></Link>
      <div className="nav-links">
        {[{ href: "/", label: "Office", icon: Box }, { href: "/finance", label: "Finance", icon: WalletCards }, { href: "/home-design", label: "Home", icon: House }, { href: "/posts", label: "Posts", icon: Images }, { href: "/eval-rollup", label: "Agent signals", icon: Activity }, { href: "/skill-regressions", label: "Skill evals", icon: FlaskConical }, { href: "/flows", label: "Flows", icon: Workflow }].map(item => (
          <Link key={item.href} href={item.href} aria-current={(path === item.href || (item.href === "/" && path.startsWith("/office"))) ? "page" : undefined}><item.icon size={17} aria-hidden="true" />{item.label}</Link>
        ))}
      </div>
      <IconButton id="os-theme-toggle" variant="ghost" label={mode === "dark" ? "Switch to light appearance" : "Switch to dark appearance"} icon={mode === "dark" ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />} onClick={toggle} />
    </nav>
  );
}
