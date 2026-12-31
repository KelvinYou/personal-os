export interface Observation {
  date: string;
  sleep_hours: number | null;
  sleep_stages: Record<"deep_min" | "light_min" | "rem_min" | "awake_min", number | null>;
  hrv: number | null;
  resting_hr: number | null;
  training_load: number | null;
  activity_minutes: number | null;
  activities: { type: string | null; name: string | null; duration_min: number | null; distance_km: number | null; avg_hr: number | null }[];
  deep_work_hours: number | null;
  energy: number | null;
  mental_load: number | null;
}

export interface DailyData {
  today: string;
  observations: Observation[];
  decisions: { id: string | null; category: string | null; status: string | null; review_date: string | null; expected_outcome: string | null }[] | null;
}

export const dailyMetrics = [
  { key: "sleep_hours", label: "Sleep", unit: " h" },
  { key: "hrv", label: "HRV", unit: " ms" },
  { key: "resting_hr", label: "Resting heart rate", unit: " bpm" },
  { key: "training_load", label: "Training load", unit: "" },
  { key: "deep_work_hours", label: "Deep work", unit: " h" },
  { key: "energy", label: "Energy", unit: "/10" },
] as const;

export type DailyMetric = { key: MetricKey; label: string; unit: string };
type MetricKey = (typeof dailyMetrics)[number]["key"] | "activity_minutes" | "mental_load";
