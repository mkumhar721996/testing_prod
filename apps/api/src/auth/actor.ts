import type { Role } from '../employees/types.js';

export interface Actor {
  id: string;
  role: Role;
}

declare module 'fastify' {
  interface FastifyRequest {
    actor: Actor;
  }
}

export const ROLES: readonly Role[] = ['hr_admin', 'manager', 'employee'];
