import type { FastifyInstance } from 'fastify';
import { requireCustomer } from '../auth/session.js';
import type { CartDeps } from '../cart/routes.js';
import { findIssues } from './check.js';

/**
 * Strictly read-only: no payment outcome (failed, declined, abandoned) ever writes the cart.
 * Stripe is called by the checkout/payment story, not here.
 */
export function registerCheckoutRoutes(app: FastifyInstance, { cart, catalogue, sessions }: CartDeps): void {
  app.post('/checkout/check', { preHandler: requireCustomer(sessions) }, async (request, reply) => {
    const lines = await cart.list(request.customerId!);
    if (lines.length === 0) return reply.code(409).send({ error: 'cart_empty' });
    const issues = await findIssues(lines, catalogue);
    if (issues.length > 0) return reply.code(409).send({ error: 'cart_not_payable', issues });
    return { ok: true };
  });
}
