import type { Activity, ActivityKind, Trip } from "./trip";

const baseUrl = () => process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

export interface NewActivityInput {
  title: string;
  dayIndex: number;
  time: string;
  kind: ActivityKind;
}

export async function fetchTrip(id: string): Promise<Trip> {
  const res = await fetch(`${baseUrl()}/trips/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error(`Trip request failed with ${res.status}`);
  return (await res.json()) as Trip;
}

export async function postActivity(id: string, input: NewActivityInput): Promise<Activity> {
  const res = await fetch(`${baseUrl()}/trips/${encodeURIComponent(id)}/activities`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(`Add activity failed with ${res.status}`);
  return (await res.json()) as Activity;
}
