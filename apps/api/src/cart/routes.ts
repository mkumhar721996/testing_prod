import type { FastifyInstance } from 'fastify';
import type { SessionResolver } from '../auth/session.js';
import { requireCustomer } from '../auth/session.js';
import type { MenuCatalogue } from '../menu/catalogue.js';
import { cartView } from './service.js';
import { MAX_QUANTITY, type CartRepository } from './types.js';

const quantity = { type: 'integer', minimum: 1, maximum: MAX_QUANTITY } as const;
const itemParams = {
  type: 'object',
  required: ['menuItemId'],
  properties: { menuItemId: { type: 'string', minLength: 1 } },
} as const;

export interface CartDeps {
  cart: CartRepository;
  catalogue: MenuCatalogue;
  sessions: SessionResolver;
}

export function registerCartRoutes(app: FastifyInstance, { cart, catalogue, sessions }: CartDeps): void {
  const preHandler = requireCustomer(sessions);

  app.get('/cart', { preHandler }, async (request) => cartView(cart, catalogue, request.customerId!));

  app.post<{ Body: { menuItemId: string; quantity?: number } }>(
    '/cart/items',
    {
      preHandler,
      schema: {
        body: {
          type: 'object',
          required: ['menuItemId'],
          additionalProperties: false,
          properties: { menuItemId: { type: 'string', minLength: 1 }, quantity },
        },
      },
    },
    async (request, reply) => {
      const { menuItemId, quantity: qty = 1 } = request.body;
      const [entry] = await catalogue.getMany([menuItemId]);
      if (!entry) return reply.code(404).send({ error: 'menu_item_not_found' });
      if (!entry.available) return reply.code(409).send({ error: 'menu_item_unavailable' });
      await cart.add(request.customerId!, menuItemId, qty, entry.pricePence);
      return reply.code(201).send(await cartView(cart, catalogue, request.customerId!));
    },
  );

  app.patch<{ Params: { menuItemId: string }; Body: { quantity: number } }>(
    '/cart/items/:menuItemId',
    {
      preHandler,
      schema: {
        params: itemParams,
        body: { type: 'object', required: ['quantity'], additionalProperties: false, properties: { quantity } },
      },
    },
    async (request, reply) => {
      const found = await cart.setQuantity(request.customerId!, request.params.menuItemId, request.body.quantity);
      if (!found) return reply.code(404).send({ error: 'cart_item_not_found' });
      return cartView(cart, catalogue, request.customerId!);
    },
  );

  app.delete<{ Params: { menuItemId: string } }>(
    '/cart/items/:menuItemId',
    { preHandler, schema: { params: itemParams } },
    async (request) => {
      await cart.remove(request.customerId!, request.params.menuItemId);
      return cartView(cart, catalogue, request.customerId!);
    },
  );
}
