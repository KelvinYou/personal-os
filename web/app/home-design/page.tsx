import type { Metadata } from "next";
import { HomePreview } from "@/components/home-design/home-preview";

export const metadata: Metadata = {
  title: "Home design · Personal OS",
  description: "Explore a mid-century minimal home in a local 3D viewer with an indoor walk mode.",
};

// Pattern: full-bleed scene like the office. A thin bar carries the title and page actions;
// the viewer fills the rest and floats its own controls over the model.
export default function HomeDesignPage() {
  return <main id="main-content" className="home-design-page"><HomePreview /></main>;
}
