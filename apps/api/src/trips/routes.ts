import type { FastifyInstance } from 'fastify';
import { activityKinds, type NewActivity, type TripRepository } from './types.js';

interface AddActivityBody extends NewActivity {
  dayIndex: number;
}

const addActivitySchema = {
  body: {
    type: 'object',
    required: ['title', 'dayIndex', 'time', 'kind'],
    properties: {
      title: { type: 'string', pattern: '\\S' },
      dayIndex: { type: 'integer', minimum: 0 },
      time: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$' },
      kind: { type: 'string', enum: [...activityKinds] },
    },
  },
};

export function registerTripRoutes(app: FastifyInstance, trips: TripRepository): void {
  app.get<{ Params: { id: string } }>('/trips/:id', async (req, reply) => {
    const trip = await trips.getTrip(req.params.id);
    if (!trip) return reply.code(404).send({ message: 'Trip not found' });
    return trip;
  });

  app.post<{ Params: { id: string }; Body: AddActivityBody }>(
    '/trips/:id/activities',
    { schema: addActivitySchema },
    async (req, reply) => {
      const { dayIndex, title, time, kind } = req.body;
      const activity = await trips.addActivity(req.params.id, dayIndex, { title: title.trim(), time, kind });
      if (!activity) return reply.code(404).send({ message: 'Trip or day not found' });
      return reply.code(201).send(activity);
    },
  );
}
