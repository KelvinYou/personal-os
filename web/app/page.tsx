import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, Box, House } from "lucide-react";
import { DashboardHeader, DashboardPage } from "@/components/shared/dashboard-page";
import { PrivacyProvider, PrivacyToggle } from "@/components/shared/privacy";
import { SectionCard } from "@/components/shared/section-card";
import { OverviewAgentActivity } from "@/components/overview-agent-activity";
import { OverviewDaily } from "@/components/overview/daily";
import { OverviewDiagnostics } from "@/components/overview/diagnostics";
import { OverviewFinance } from "@/components/overview/finance";
import { OverviewNote, OverviewSection } from "@/components/overview/section";
import { OverviewSocial } from "@/components/overview/social";

export const metadata: Metadata = { title: "Overview · Personal OS" };

const sections = [
  { id: "overview-agents", title: "Agent work" },
  { id: "overview-finance", title: "Finance" },
  { id: "overview-daily", title: "Health & daily life" },
  { id: "overview-social", title: "Social accounts" },
  { id: "overview-diagnostics", title: "Diagnostics" },
  { id: "overview-spaces", title: "Spaces" },
];
const spaces = [
  { href: "/office", label: "3D Office", description: "Explore the Lab and Finance desks.", icon: Box },
  { href: "/home-design", label: "Home design", description: "Walk through the apartment model.", icon: House },
];

function LoadingSection({ id, title }: { id: string; title: string }) {
  return <OverviewSection id={id} title={title}><div role="status"><OverviewNote>Loading records…</OverviewNote></div></OverviewSection>;
}

export default async function Overview({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  // The root used to host Office. Carry existing scene and workstation links forward.
  if (["mode", "scenario", "scene", "dept", "station"].some(key => params[key] !== undefined)) {
    const query = new URLSearchParams();
    for (const [key, values] of Object.entries(params)) {
      if (values === undefined) continue;
      for (const value of Array.isArray(values) ? values : [values]) query.append(key, value);
    }
    redirect(`/office?${query}`);
  }
  const [agents, finance, daily, social, diagnostics, spaceSection] = sections;
  return (
    <PrivacyProvider><DashboardPage className="dashboard-overview">
      <DashboardHeader title="Overview" description="Agent work, finances, daily records and publishing." className="dashboard-overview-header"
        actions={<PrivacyToggle />} />
      <nav aria-label="On this page" className="overview-jump-nav">
        {sections.map(({ id, title }) => <Link key={id} href={`#${id}`}>{title}</Link>)}
      </nav>

      <OverviewSection {...agents} href="/board" linkLabel="Open agent board">
        <SectionCard title="Observed local sessions" headingLevel={3}>
          <OverviewAgentActivity />
        </SectionCard>
      </OverviewSection>
      <Suspense fallback={<LoadingSection {...finance} />}><OverviewFinance /></Suspense>
      <Suspense fallback={<LoadingSection {...daily} />}><OverviewDaily /></Suspense>
      <Suspense fallback={<LoadingSection {...social} />}><OverviewSocial /></Suspense>
      <Suspense fallback={<LoadingSection {...diagnostics} />}><OverviewDiagnostics /></Suspense>

      <OverviewSection {...spaceSection}>
        <ul className="overview-links">
          {spaces.map(({ href, label, description, icon: Icon }) => (
            <li key={href}>
              <Link href={href} className="overview-link">
                <Icon className="overview-link-icon" size={20} aria-hidden="true" />
                <span><strong>{label}</strong><span className="overview-link-description">{description}</span></span>
                <ChevronRight size={17} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </OverviewSection>
    </DashboardPage></PrivacyProvider>
  );
}
