import { SignJWT } from 'jose';
import { buildApp } from '../src/app.js';
import { MemoryEmployeeRepository } from '../src/employees/memory-repository.js';
import type { Role } from '../src/employees/types.js';

export const SECRET = 'test-secret-for-unit-tests';

export async function headersFor(role: Role, sub = `user-${role}`) {
  const token = await new SignJWT({ role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(sub)
    .sign(new TextEncoder().encode(SECRET));
  return { authorization: `Bearer ${token}` };
}

export async function setup() {
  const repo = new MemoryEmployeeRepository();
  const root = repo.seedRoot('Sara Lindqvist', 'sara.lindqvist@example.com');
  const app = buildApp({ employees: repo, authSecret: SECRET });
  const hr = await headersFor('hr_admin');
  const validBody = {
    name: 'Amara Okafor',
    workEmail: 'amara.okafor@example.com',
    workPhone: '+44 20 7946 0321',
    jobTitle: 'Support lead',
    department: 'Customer support',
    managerId: root.id,
    startDate: '2024-01-15',
  };
  return { app, repo, root, hr, validBody };
}
