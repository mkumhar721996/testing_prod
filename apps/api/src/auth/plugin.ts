import type { FastifyReply, FastifyRequest } from 'fastify';
import { jwtVerify } from 'jose';
import { ROLES, type Actor } from './actor.js';
import type { Role } from '../employees/types.js';

const PUBLIC_PATHS = new Set(['/health']);

/** onRequest hook factory: verifies the HS256 bearer token and sets `request.actor`. */
export function authHook(secret: string) {
  const key = new TextEncoder().encode(secret);
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (PUBLIC_PATHS.has(request.url.split('?')[0])) return;
    if (!secret) return reply.code(401).send({ code: 'unauthenticated' });
    const header = request.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    try {
      const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] });
      const role = payload.role as Role;
      if (!payload.sub || !ROLES.includes(role)) throw new Error('bad claims');
      request.actor = { id: payload.sub, role } satisfies Actor;
    } catch {
      return reply.code(401).send({ code: 'unauthenticated' });
    }
  };
}

/** Returns true when the actor holds the role; otherwise replies 403. */
export function requireRole(role: Role, request: FastifyRequest, reply: FastifyReply): boolean {
  if (request.actor.role === role) return true;
  reply.code(403).send({ code: 'forbidden' });
  return false;
}
