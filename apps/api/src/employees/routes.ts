import type { FastifyInstance, FastifyReply } from 'fastify';
import { requireRole } from '../auth/plugin.js';
import type { EmployeeRepository } from './repository.js';
import type { DuplicateCandidate, EmployeePatch } from './types.js';
import { validateNewEmployee, validatePatch, type FieldErrors, type FieldValues } from './validation.js';

function invalid(reply: FastifyReply, fields: FieldErrors) {
  return reply.code(422).send({ code: 'validation_failed', fields });
}

export function registerEmployeeRoutes(app: FastifyInstance, repo: EmployeeRepository) {
  async function departmentId(name: string): Promise<number | undefined> {
    const departments = await repo.listDepartments();
    return departments.find((d) => d.name === name || String(d.id) === name)?.id;
  }

  async function managerExists(id: string): Promise<boolean> {
    return (await repo.get(id)) !== null;
  }

  /** True when making `managerId` the manager of `id` would make `id` its own (direct or indirect) manager. */
  async function createsCycle(id: string, managerId: string): Promise<boolean> {
    const seen = new Set<string>();
    for (let next: string | null = managerId; next && !seen.has(next); ) {
      if (next === id) return true;
      seen.add(next);
      next = (await repo.get(next))?.managerId ?? null;
    }
    return false;
  }

  async function duplicate(c: DuplicateCandidate, reply: FastifyReply) {
    const existing = await repo.findDuplicate(c);
    if (!existing) return false;
    reply.code(409).send({ code: 'duplicate_employee', existing });
    return true;
  }

  app.get('/employees', async (request) => {
    const { q } = request.query as { q?: string };
    return repo.list(q);
  });

  app.get('/departments', async () => repo.listDepartments());

  app.get('/employees/:id', async (request, reply) => {
    const employee = await repo.get((request.params as { id: string }).id);
    return employee ?? reply.code(404).send({ code: 'not_found' });
  });

  app.post('/employees', async (request, reply) => {
    if (!requireRole('hr_admin', request, reply)) return reply;
    const { values, fields } = validateNewEmployee(request.body);
    const deptId = values.department ? await departmentId(values.department) : undefined;
    if (values.department && deptId === undefined) fields.department = 'Select a department.';
    if (values.managerId && !fields.managerId && !(await managerExists(values.managerId))) {
      fields.managerId = 'Select a manager.';
    }
    if (Object.keys(fields).length > 0) return invalid(reply, fields);
    if (await duplicate(values, reply)) return reply;
    try {
      const created = await repo.create(
        {
          name: values.name,
          workEmail: values.workEmail,
          workPhone: values.workPhone,
          jobTitle: values.jobTitle,
          departmentId: deptId as number,
          managerId: values.managerId,
          startDate: values.startDate,
        },
        request.actor.id,
      );
      return reply.code(201).send(created);
    } catch (err) {
      // A concurrent create can slip past the check above; the unique index on lower(work_email) catches it.
      if ((err as { code?: string }).code === '23505' && (await duplicate(values, reply))) return reply;
      throw err;
    }
  });

  app.patch('/employees/:id', async (request, reply) => {
    if (!requireRole('hr_admin', request, reply)) return reply;
    const { id } = request.params as { id: string };
    const current = await repo.get(id);
    if (!current) return reply.code(404).send({ code: 'not_found' });

    const { values, fields } = validatePatch(request.body);
    const patch: EmployeePatch = {};
    const { department, ...rest } = values as Partial<FieldValues>;
    Object.assign(patch, rest);
    if (department !== undefined) {
      const deptId = await departmentId(department);
      if (deptId === undefined) fields.department = 'Select a department.';
      else patch.departmentId = deptId;
    }
    if (patch.managerId && !fields.managerId) {
      if (!(await managerExists(patch.managerId))) fields.managerId = 'Select a manager.';
      else if (await createsCycle(id, patch.managerId)) fields.managerId = 'Select a different manager.';
    }
    if (Object.keys(fields).length > 0) return invalid(reply, fields);

    const merged = { ...current, ...patch };
    const candidate = { workEmail: merged.workEmail, name: merged.name, startDate: merged.startDate, excludeId: id };
    if (await duplicate(candidate, reply)) return reply;
    try {
      const updated = await repo.update(id, patch, request.actor.id);
      return updated ?? reply.code(404).send({ code: 'not_found' });
    } catch (err) {
      if ((err as { code?: string }).code === '23505' && (await duplicate(candidate, reply))) return reply;
      throw err;
    }
  });
}
