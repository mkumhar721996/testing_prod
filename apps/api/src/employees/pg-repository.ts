import type pg from 'pg';
import { formatEmployeeNumber, type EmployeeRepository } from './repository.js';
import type {
  Department,
  DuplicateCandidate,
  Employee,
  EmployeePatch,
  EmployeeRef,
  EmployeeSummary,
  NewEmployee,
} from './types.js';

const SELECT = `
  SELECT e.id, e.employee_number, e.name, e.work_email, e.work_phone, e.job_title,
         e.department_id, d.name AS department, e.manager_id, m.name AS manager_name,
         to_char(e.start_date, 'YYYY-MM-DD') AS start_date, e.status, e.updated_at, e.updated_by
  FROM employees e
  JOIN departments d ON d.id = e.department_id
  LEFT JOIN employees m ON m.id = e.manager_id`;

type Row = Record<string, any>;

function toEmployee(r: Row): Employee {
  return {
    id: r.id,
    employeeNumber: formatEmployeeNumber(r.employee_number),
    name: r.name,
    workEmail: r.work_email,
    workPhone: r.work_phone,
    jobTitle: r.job_title,
    departmentId: r.department_id,
    department: r.department,
    managerId: r.manager_id,
    managerName: r.manager_name,
    startDate: r.start_date,
    status: r.status,
    updatedAt: new Date(r.updated_at).toISOString(),
    updatedBy: r.updated_by,
  };
}

const COLUMNS: Record<keyof EmployeePatch, string> = {
  name: 'name',
  workEmail: 'work_email',
  workPhone: 'work_phone',
  jobTitle: 'job_title',
  departmentId: 'department_id',
  managerId: 'manager_id',
  startDate: 'start_date',
};

export class PgEmployeeRepository implements EmployeeRepository {
  constructor(private readonly pool: pg.Pool) {}

  async list(q?: string): Promise<EmployeeSummary[]> {
    const needle = q?.trim();
    if (!needle) {
      const { rows } = await this.pool.query(`${SELECT} ORDER BY e.name`);
      return rows.map(toEmployee);
    }
    const pattern = `%${needle.replace(/[\\%_]/g, '\\$&')}%`;
    const { rows } = await this.pool.query(
      `${SELECT}
       WHERE e.name ILIKE $1 OR e.work_email ILIKE $1
          OR ('EMP-' || lpad(e.employee_number::text, 4, '0')) ILIKE $1
       ORDER BY e.name`,
      [pattern],
    );
    return rows.map(toEmployee);
  }

  async get(id: string): Promise<Employee | null> {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const { rows } = await this.pool.query(`${SELECT} WHERE e.id = $1`, [id]);
    return rows[0] ? toEmployee(rows[0]) : null;
  }

  async findDuplicate(c: DuplicateCandidate): Promise<EmployeeRef | null> {
    const { rows } = await this.pool.query(
      `SELECT id, employee_number, name FROM employees
       WHERE (lower(work_email) = lower($1) OR (lower(name) = lower($2) AND start_date = $3::date))
         AND ($4::uuid IS NULL OR id <> $4::uuid)
       ORDER BY employee_number LIMIT 1`,
      [c.workEmail, c.name, c.startDate, c.excludeId ?? null],
    );
    const r = rows[0];
    return r ? { id: r.id, employeeNumber: formatEmployeeNumber(r.employee_number), name: r.name } : null;
  }

  async create(input: NewEmployee, actorId: string): Promise<Employee> {
    const { rows } = await this.pool.query(
      `INSERT INTO employees (name, work_email, work_phone, job_title, department_id, manager_id, start_date, updated_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [input.name, input.workEmail, input.workPhone, input.jobTitle, input.departmentId, input.managerId, input.startDate, actorId],
    );
    return (await this.get(rows[0].id)) as Employee;
  }

  async update(id: string, patch: EmployeePatch, actorId: string): Promise<Employee | null> {
    const keys = (Object.keys(patch) as (keyof EmployeePatch)[]).filter((k) => k in COLUMNS);
    const sets = keys.map((k, i) => `${COLUMNS[k]} = $${i + 3}`);
    sets.push('updated_at = now()', 'updated_by = $2');
    const { rowCount } = await this.pool.query(`UPDATE employees SET ${sets.join(', ')} WHERE id = $1`, [
      id,
      actorId,
      ...keys.map((k) => patch[k]),
    ]);
    return rowCount ? this.get(id) : null;
  }

  async listDepartments(): Promise<Department[]> {
    const { rows } = await this.pool.query('SELECT id, name FROM departments ORDER BY name');
    return rows;
  }
}
