import type { Metadata } from "next";
import { HealthHistory } from "@/components/daily/health-history";
import { OpenDecisions } from "@/components/daily/records";
import { DashboardHeader, DashboardPage } from "@/components/shared/dashboard-page";
import { SectionCard } from "@/components/shared/section-card";
import { loadDaily } from "@/lib/daily-server";

export const metadata: Metadata = { title: "Health & daily life · Personal OS" };
export const dynamic = "force-dynamic";

export default async function HealthPage() {
  const data = await loadDaily(90);

  return <DashboardPage className="flex flex-col gap-8">
    <DashboardHeader title="Health & daily life" description="Sleep, recovery, training and daily activity from your personal logs." />
    {data ? <HealthHistory today={data.today} observations={data.observations} /> :
      <SectionCard title="Daily records"><p role="status" className="text-sm text-muted-foreground">Daily observations are unavailable. Check that your local data and Python environment are set up.</p></SectionCard>}
    <SectionCard title="Open decisions">
      <OpenDecisions decisions={data?.decisions ?? null} />
    </SectionCard>
  </DashboardPage>;
}
