import type { FastifyInstance } from 'fastify';
import { MIN_MONTHLY_AMOUNT, type SipRepository } from '../sip/repository.js';

export function registerSipRoutes(app: FastifyInstance, sip: SipRepository): void {
  app.get('/api/sip', async () => sip.get());

  app.post('/api/sip/pause', async () => sip.setStatus('Paused'));

  app.post('/api/sip/resume', async () => sip.setStatus('Active'));

  app.patch('/api/sip', async (req, reply) => {
    const amount = (req.body as { monthlyAmount?: unknown } | null)?.monthlyAmount;
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < MIN_MONTHLY_AMOUNT) {
      return reply
        .code(400)
        .send({ error: 'amount_too_small', message: `Enter an amount of at least $${MIN_MONTHLY_AMOUNT}.` });
    }
    return sip.setMonthlyAmount(amount);
  });
}
