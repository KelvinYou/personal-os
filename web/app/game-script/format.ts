const options = { timeZone: "Asia/Kuala_Lumpur" };
const date = new Intl.DateTimeFormat("en-MY", { ...options, dateStyle: "medium" });
const clock = new Intl.DateTimeFormat("en-MY", { ...options, timeStyle: "short" });
const timestamp = new Intl.DateTimeFormat("en-MY", { ...options, dateStyle: "medium", timeStyle: "short" });
const scoreFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 3 });

export const formatDate = (at: string) => date.format(new Date(at));
export const formatClock = (at: string) => clock.format(new Date(at));
export const formatTime = (at: string) => timestamp.format(new Date(at));
export const formatScore = (score: number | null) => score == null ? "—" : scoreFormat.format(score);
