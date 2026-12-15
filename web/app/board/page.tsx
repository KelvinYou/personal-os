import path from "node:path";
import type { Metadata } from "next";
import { AgentBoard } from "@/components/board/agent-board";
import { loadOfficeSkills } from "@/lib/office-skills";
import "./board.css";

export const metadata: Metadata = {
  title: "Agent board · Personal OS",
  description: "Today's agent sessions as columns: needs you, ready for review, working, done.",
};

export const dynamic = "force-dynamic";

export default function BoardPage() {
  try { return <AgentBoard roster={loadOfficeSkills(path.resolve(process.cwd(), ".."))} />; }
  catch { return <AgentBoard roster={[]} rosterError="Cannot read the repository skill roster, so skill names fall back to raw ids. Check .agents/skills and reload." />; }
}
