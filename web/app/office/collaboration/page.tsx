import { ButtonLink } from "@/components/ui/button";
import { DashboardHeader, DashboardPage } from "@/components/shared/dashboard-page";
import type { Metadata } from "next";
import { CollaborationWorkspace } from "@/components/office-collaboration/workspace";

export const metadata: Metadata = { title: "Office collaboration · Personal OS" };
export default function CollaborationPage() {
  return <DashboardPage className="space-y-8">
    <DashboardHeader title="Office collaboration" description="Claim tasks, hand off evidence and reserve shared resources."
      actions={<ButtonLink href="/office">Back to office</ButtonLink>} />
    <CollaborationWorkspace />
  </DashboardPage>;
}
