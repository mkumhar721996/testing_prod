import type { Activity, NewActivity, Trip, TripRepository } from './types.js';

function seedTrip(): Trip {
  const a = (id: number, title: string, time: string, kind: Activity['kind'], cost: number, done = false): Activity => ({
    id: `TRIP-${id}`,
    title,
    time,
    kind,
    cost,
    done,
  });
  return {
    id: 'lisbon-porto',
    name: 'Lisbon and Porto',
    dates: '12–16 May',
    travellers: ['Amara Okafor', 'Tomás Ribeiro'],
    budget: 1850,
    spent: 1240,
    days: [
      {
        label: 'Day 1',
        date: 'Tue 12 May',
        activities: [
          a(101, 'Land at Humberto Delgado airport', '09:40', 'Flight', 0, true),
          a(102, 'Check in at Casa do Alfama', '12:00', 'Stay', 0, true),
          a(103, 'Walk through Alfama to the Miradouro', '16:00', 'Sight', 0),
        ],
      },
      {
        label: 'Day 2',
        date: 'Wed 13 May',
        activities: [
          a(104, 'Belém Tower and pastéis de Belém', '10:00', 'Sight', 22),
          a(105, 'Dinner at Time Out Market', '20:00', 'Food', 48),
        ],
      },
      {
        label: 'Day 3',
        date: 'Thu 14 May',
        activities: [
          a(106, 'Train to Porto from Santa Apolónia', '08:15', 'Transport', 31),
          a(107, "Port tasting at Graham's", '15:30', 'Food', 35),
        ],
      },
      {
        label: 'Day 4',
        date: 'Fri 15 May',
        activities: [
          a(108, 'Tram 28 through Graça and Estrela', '10:00', 'Transport', 0),
          a(109, 'Fado dinner in Alfama', '20:30', 'Food', 0),
        ],
      },
    ],
  };
}

export function createInMemoryTripRepository(): TripRepository {
  const trips = new Map<string, Trip>([['lisbon-porto', seedTrip()]]);
  return {
    async getTrip(id) {
      return trips.get(id);
    },
    async addActivity(id, dayIndex, input: NewActivity) {
      const trip = trips.get(id);
      const day = trip?.days[dayIndex];
      if (!trip || !day) return undefined;
      const count = trip.days.reduce((n, d) => n + d.activities.length, 0);
      const activity: Activity = { id: `TRIP-${101 + count}`, ...input, cost: 0, done: false };
      day.activities.push(activity);
      return activity;
    },
  };
}
