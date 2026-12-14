export type ActivityKind = "Flight" | "Stay" | "Sight" | "Food" | "Transport";

export interface Activity {
  id: string;
  title: string;
  time: string;
  kind: ActivityKind;
  cost: number;
  done: boolean;
}

export interface TripDay {
  label: string;
  date: string;
  activities: Activity[];
}

export interface Trip {
  id: string;
  name: string;
  dates: string;
  travellers: string[];
  budget: number;
  spent: number;
  days: TripDay[];
}

export type Filter = "all" | ActivityKind;

export const kindBadge: Record<ActivityKind, string> = {
  Flight: "badge-info",
  Stay: "badge-primary",
  Sight: "badge-success",
  Food: "badge-warning",
  Transport: "",
};

export function filterDays(days: TripDay[], filter: Filter): TripDay[] {
  if (filter === "all") return days;
  return days.map((d) => ({ ...d, activities: d.activities.filter((a) => a.kind === filter) }));
}

export function countActivities(days: TripDay[]): number {
  return days.reduce((n, d) => n + d.activities.length, 0);
}

export function countLabel(n: number): string {
  return `${n} ${n === 1 ? "activity" : "activities"}`;
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(amount);
}
