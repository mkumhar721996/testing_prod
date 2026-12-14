// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TripItinerary } from "@/app/trips/_components/TripItinerary";
import type { Trip } from "@/lib/trip";

const a = (id: number, title: string, kind: string, day: number) => ({
  id: `TRIP-${id}`, title, time: "10:00", kind, cost: 0, done: false, day,
});
const items = [
  a(101, "Land at airport", "Flight", 0),
  a(103, "Walk through Alfama to the Miradouro", "Sight", 0),
  a(104, "Belém Tower and pastéis de Belém", "Sight", 1),
  a(105, "Dinner at Time Out Market", "Food", 1),
  a(106, "Train to Porto", "Transport", 2),
];
function makeTrip(empty = false): Trip {
  return {
    id: "lisbon-porto",
    name: "Lisbon and Porto",
    dates: "12–16 May",
    travellers: ["Amara Okafor", "Tomás Ribeiro"],
    budget: 1850,
    spent: 1240,
    days: [0, 1, 2, 3].map((i) => ({
      label: `Day ${i + 1}`,
      date: `d${i}`,
      activities: empty ? [] : items.filter((x) => x.day === i).map(({ day: _d, ...rest }) => rest as never),
    })),
  };
}

let fetchMock: ReturnType<typeof vi.fn>;
function mockFetch(trip: Trip, failFirst = false) {
  let failed = !failFirst;
  fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === "POST") {
      const body = JSON.parse(init.body as string);
      const activity = { id: "TRIP-200", title: body.title, time: body.time, kind: body.kind, cost: 0, done: false };
      return new Response(JSON.stringify(activity), { status: 201 });
    }
    if (!failed) {
      failed = true;
      throw new Error("offline");
    }
    // After a failure the retry stays pending so the loading state can be observed.
    if (failFirst) return new Promise<Response>(() => {});
    return new Response(JSON.stringify(trip), { status: 200 });
  });
  vi.stubGlobal("fetch", fetchMock);
}

beforeEach(() => mockFetch(makeTrip()));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const open = async (user: ReturnType<typeof userEvent.setup>) => {
  await screen.findByRole("heading", { level: 1 });
  await user.click(screen.getByRole("button", { name: "Add activity" }));
  return screen.getByRole("dialog");
};

describe("TripItinerary", () => {
  it("AC1 shows the heading and subtitle", async () => {
    render(<TripItinerary tripId="lisbon-porto" />);
    expect(await screen.findByRole("heading", { level: 1, name: "Lisbon and Porto" })).toBeTruthy();
    expect(screen.getByText("12–16 May, 2 travellers: Amara Okafor and Tomás Ribeiro")).toBeTruthy();
  });

  it("AC2-4 filters by Sights, restores with All, and updates the count", async () => {
    const user = userEvent.setup();
    render(<TripItinerary tripId="lisbon-porto" />);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getByText("5 activities")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Sights" }));
    expect(screen.queryByText("Dinner at Time Out Market")).toBeNull();
    expect(screen.getByText("Belém Tower and pastéis de Belém")).toBeTruthy();
    expect(screen.getByText("2 activities")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "All" }));
    expect(screen.getByText("Dinner at Time Out Market")).toBeTruthy();
    expect(screen.getByText("5 activities")).toBeTruthy();
  });

  it("AC5 share shows a toast", async () => {
    const user = userEvent.setup();
    render(<TripItinerary tripId="lisbon-porto" />);
    await screen.findByRole("heading", { level: 1 });
    await user.click(screen.getByRole("button", { name: "Share trip" }));
    expect(await screen.findByText("Link to Lisbon and Porto copied")).toBeTruthy();
  });

  it("AC6-7 empty name shows the error, keeps the dialog open, does not post", async () => {
    const user = userEvent.setup();
    render(<TripItinerary tripId="lisbon-porto" />);
    const dialog = await open(user);
    await user.click(within(dialog).getByRole("button", { name: "Add activity" }));
    expect(screen.getByText("Enter a name for this activity.")).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false);
  });

  it("AC8-10 adds an activity to Day 2", async () => {
    const user = userEvent.setup();
    render(<TripItinerary tripId="lisbon-porto" />);
    const dialog = await open(user);
    await user.type(within(dialog).getByLabelText("Activity"), "Visit LX Factory");
    await user.selectOptions(within(dialog).getByLabelText("Day"), "Day 2");
    await user.click(within(dialog).getByRole("button", { name: "Add activity" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(await screen.findByText("Activity added to Day 2")).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "Day 2" })).getByText("Visit LX Factory")).toBeTruthy();
  });

  it("AC11 cancel closes the dialog", async () => {
    const user = userEvent.setup();
    render(<TripItinerary tripId="lisbon-porto" />);
    await open(user);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("AC12 error then Try again shows loading", async () => {
    mockFetch(makeTrip(), true);
    const user = userEvent.setup();
    render(<TripItinerary tripId="lisbon-porto" />);
    expect(await screen.findByRole("alert")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByLabelText("Loading trip days")).toBeTruthy();
  });

  it("AC13 shows the empty state when there are no activities", async () => {
    mockFetch(makeTrip(true));
    render(<TripItinerary tripId="lisbon-porto" />);
    expect(await screen.findByRole("heading", { name: "No activities planned yet" })).toBeTruthy();
  });
});
