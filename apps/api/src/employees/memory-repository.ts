import { randomUUID } from 'node:crypto';
import { formatEmployeeNumber, matchesQuery, type EmployeeRepository } from './repository.js';
import type {
  Department,
  DuplicateCandidate,
  Employee,
  EmployeePatch,
  EmployeeRef,
  EmployeeSummary,
  NewEmployee,
} from './types.js';

export const DEPARTMENTS: Department[] = [
  { id: 1, name: 'Customer support' },
  { id: 2, name: 'Engineering' },
  { id: 3, name: 'Finance' },
  { id: 4, name: 'People' },
];

export class MemoryEmployeeRepository implements EmployeeRepository {
  private rows = new Map<string, Employee>();
  private counter = 0;

  /** Insert a manager-less root employee, as `seed-root` does in Postgres. */
  seedRoot(name: string, workEmail: string): Employee {
    return this.insert(
      { name, workEmail, workPhone: null, jobTitle: 'Founder', departmentId: 4, managerId: '', startDate: '2020-01-01' },
      null,
    );
  }

  private insert(input: NewEmployee, actorId: string | null): Employee {
    const id = randomUUID();
    this.counter += 1;
    const row: Employee = {
      id,
      employeeNumber: formatEmployeeNumber(this.counter),
      name: input.name,
      workEmail: input.workEmail,
      workPhone: input.workPhone,
      jobTitle: input.jobTitle,
      departmentId: input.departmentId,
      department: this.departmentName(input.departmentId),
      managerId: input.managerId || null,
      managerName: null,
      startDate: input.startDate,
      status: 'Active',
      updatedAt: new Date().toISOString(),
      updatedBy: actorId,
    };
    this.rows.set(id, row);
    return this.view(row);
  }

  private departmentName(id: number): string {
    return DEPARTMENTS.find((d) => d.id === id)?.name ?? '';
  }

  private view(row: Employee): Employee {
    return { ...row, managerName: row.managerId ? (this.rows.get(row.managerId)?.name ?? null) : null };
  }

  async list(q?: string): Promise<EmployeeSummary[]> {
    return [...this.rows.values()]
      .map((r) => this.view(r))
      .filter((e) => matchesQuery(e, q))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async get(id: string): Promise<Employee | null> {
    const row = this.rows.get(id);
    return row ? this.view(row) : null;
  }

  async findDuplicate(c: DuplicateCandidate): Promise<EmployeeRef | null> {
    const email = c.workEmail.toLowerCase();
    const name = c.name.toLowerCase();
    for (const r of this.rows.values()) {
      if (r.id === c.excludeId) continue;
      if (r.workEmail.toLowerCase() === email || (r.name.toLowerCase() === name && r.startDate === c.startDate)) {
        return { id: r.id, employeeNumber: r.employeeNumber, name: r.name };
      }
    }
    return null;
  }

  async create(input: NewEmployee, actorId: string): Promise<Employee> {
    return this.insert(input, actorId);
  }

  async update(id: string, patch: EmployeePatch, actorId: string): Promise<Employee | null> {
    const row = this.rows.get(id);
    if (!row) return null;
    Object.assign(row, patch, { updatedAt: new Date().toISOString(), updatedBy: actorId });
    row.department = this.departmentName(row.departmentId);
    return this.view(row);
  }

  async listDepartments(): Promise<Department[]> {
    return DEPARTMENTS;
  }
}
