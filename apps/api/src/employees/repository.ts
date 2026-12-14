import type {
  Department,
  DuplicateCandidate,
  Employee,
  EmployeePatch,
  EmployeeRef,
  EmployeeSummary,
  NewEmployee,
} from './types.js';

export interface EmployeeRepository {
  list(q?: string): Promise<EmployeeSummary[]>;
  get(id: string): Promise<Employee | null>;
  findDuplicate(c: DuplicateCandidate): Promise<EmployeeRef | null>;
  create(input: NewEmployee, actorId: string): Promise<Employee>;
  update(id: string, patch: EmployeePatch, actorId: string): Promise<Employee | null>;
  listDepartments(): Promise<Department[]>;
}

export function formatEmployeeNumber(n: number): string {
  return `EMP-${String(n).padStart(4, '0')}`;
}

export function matchesQuery(e: EmployeeSummary, q?: string): boolean {
  const needle = q?.trim().toLowerCase();
  if (!needle) return true;
  return [e.name, e.workEmail, e.employeeNumber].some((v) => v.toLowerCase().includes(needle));
}
