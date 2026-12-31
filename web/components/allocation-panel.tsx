"use client";
import { useState } from "react";
import type { AllocationSlice } from "@/lib/report";
import type { InvestmentAllocation } from "@/lib/activity.gen";
import { AllocationBar } from "@/components/allocation-bar";
import { ToggleButton } from "@/components/ui/action";
import { DataState } from "@/components/shared/data-state";

export function AllocationPanel({ slices, investments }: { slices: AllocationSlice[]; investments: InvestmentAllocation | null }) {
  const [view, setView] = useState<"assets" | "investments">("assets");
  return <div className="space-y-4">
    <div className="finance-chart-controls w-fit" role="group" aria-label="Allocation scope">
      <ToggleButton size="sm" variant="ghost" label="All assets" isPressed={view === "assets"} onPressedChange={() => setView("assets")} />
      <ToggleButton size="sm" variant="ghost" label="Stocks & ETFs" isPressed={view === "investments"} onPressedChange={() => setView("investments")} />
    </div>
    {view === "assets" ? <AllocationBar slices={slices} /> : investments ? <>
      {investments.incomplete && <p className="text-sm text-warning">Incomplete: unpriced holdings ({investments.unpriced_symbols.join(", ")}) are excluded.</p>}
      <AllocationBar slices={investments.slices} ranked />
    </> : <DataState state="error" title="Investment allocation unavailable" description="The latest holdings projection could not be loaded. Asset categories remain available." />}
  </div>;
}
