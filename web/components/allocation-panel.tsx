"use client";
import { useState } from "react";
import type { AllocationSlice } from "@/lib/report";
import type { InvestmentAllocation } from "@/lib/activity.gen";
import { AllocationBar } from "@/components/allocation-bar";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { DataState } from "@/components/shared/data-state";

export function AllocationPanel({ slices, total, investments, stacked = false }: { slices: AllocationSlice[]; total: number; investments: InvestmentAllocation | null; stacked?: boolean }) {
  const [view, setView] = useState<"assets" | "investments">("assets");
  return <div className="space-y-4">
    <div className="flex gap-2" role="group" aria-label="Allocation scope">
      <ToggleButton size="sm" label="All assets" isPressed={view === "assets"} onPressedChange={() => setView("assets")} />
      <ToggleButton size="sm" label="Stocks & ETFs" isPressed={view === "investments"} onPressedChange={() => setView("investments")} />
    </div>
    <p className="text-xs text-muted-foreground">{view === "assets" ? "Denominator: gross tracked assets in MYR, before debt." : "Denominator: priced stocks and ETFs only, converted to MYR. Cash and funds are excluded."}</p>
    {view === "assets" ? <AllocationBar slices={slices} total={total} stacked={stacked} /> : investments ? <>
      {investments.incomplete && <p className="text-sm text-warning">Incomplete: unpriced holdings ({investments.unpriced_symbols.join(", ")}) are excluded.</p>}
      <AllocationBar slices={investments.slices} total={investments.total_myr} ranked stacked={stacked} />
    </> : <DataState state="error" title="Investment allocation unavailable" description="The latest holdings projection could not be loaded. Asset categories remain available." />}
  </div>;
}
