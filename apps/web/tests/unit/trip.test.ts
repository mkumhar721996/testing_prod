import { describe, expect, it } from "vitest";
import { countActivities, countLabel, filterDays, formatMoney, type TripDay } from "@/lib/trip";

const act = (id: string, kind: TripDay["activities"][number]["kind"]) => ({
  id,
  title: id,
  time: "10:00",
  kind,
  cost: 0,
  done: false,
});
const days: TripDay[] = [
  { label: "Day 1", date: "a", activities: [act("a", "Sight"), act("b", "Food")] },
  { label: "Day 2", date: "b", activities: [act("c", "Sight")] },
];

describe("trip logic", () => {
  it("filters to one kind and keeps every day", () => {
    const out = filterDays(days, "Sight");
    expect(out).toHaveLength(2);
    expect(out.every((d) => d.activities.every((a) => a.kind === "Sight"))).toBe(true);
  });
  it("keeps everything for All", () => {
    expect(countActivities(filterDays(days, "all"))).toBe(3);
  });
  it("labels counts", () => {
    expect(countLabel(1)).toBe("1 activity");
    expect(countLabel(9)).toBe("9 activities");
  });
  it("formats euros", () => {
    expect(formatMoney(22)).toContain("22");
    expect(formatMoney(22)).toContain("€");
  });
});
