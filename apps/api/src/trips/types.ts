export const activityKinds = ['Flight', 'Stay', 'Sight', 'Food', 'Transport'] as const;
export type ActivityKind = (typeof activityKinds)[number];

export interface Activity {
  id: string;
  title: string;
  time: string;
  kind: ActivityKind;
  cost: number;
  done: boolean;
}

export interface NewActivity {
  title: string;
  time: string;
  kind: ActivityKind;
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

export interface TripRepository {
  getTrip(id: string): Promise<Trip | undefined>;
  addActivity(id: string, dayIndex: number, input: NewActivity): Promise<Activity | undefined>;
}
