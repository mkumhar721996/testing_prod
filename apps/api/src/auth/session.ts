import type { FastifyReply, FastifyRequest } from 'fastify';

/** Port to the sign-in story: maps a session token to the signed-in customer. */
export interface SessionResolver {
  customerIdFor(token: string | undefined): Promise<string | null>;
}

declare module 'fastify' {
  interface FastifyRequest {
    customerId?: string;
  }
}

export function requireCustomer(sessions: SessionResolver) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const header = request.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined;
    const customerId = await sessions.customerIdFor(token);
    if (!customerId) {
      await reply.code(401).send({ error: 'unauthenticated' });
      return;
    }
    request.customerId = customerId;
  };
}
