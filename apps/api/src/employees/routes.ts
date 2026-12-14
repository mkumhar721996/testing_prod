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
    if (patch.managerId && !(await managerExists(patch.managerId))) fields.managerId = 'Select a manager.';
    if (Object.keys(fields).length > 0) return invalid(reply, fields);

    const merged = { ...current, ...patch };
    if (await duplicate({ workEmail: merged.workEmail, name: merged.name, startDate: merged.startDate, excludeId: id }, reply)) {
      return reply;
    }
    const updated = await repo.update(id, patch, request.actor.id);
    return updated ?? reply.code(404).send({ code: 'not_found' });
  });
}
