export type Role = 'hr_admin' | 'manager' | 'employee';

export interface Department {
  id: number;
  name: string;
}

export interface Employee {
  id: string;
  employeeNumber: string;
  name: string;
  workEmail: string;
  workPhone: string | null;
  jobTitle: string;
  departmentId: number;
  department: string;
  managerId: string | null;
  managerName: string | null;
  startDate: string;
  status: string;
  updatedAt: string;
  updatedBy: string | null;
}

export type EmployeeSummary = Pick<
  Employee,
  | 'id'
  | 'employeeNumber'
  | 'name'
  | 'workEmail'
  | 'jobTitle'
  | 'department'
  | 'managerId'
  | 'managerName'
  | 'startDate'
>;

export interface EmployeeRef {
  id: string;
  employeeNumber: string;
  name: string;
}

export interface NewEmployee {
  name: string;
  workEmail: string;
  workPhone: string | null;
  jobTitle: string;
  departmentId: number;
  managerId: string;
  startDate: string;
}

export type EmployeePatch = Partial<NewEmployee>;

export interface DuplicateCandidate {
  workEmail: string;
  name: string;
  startDate: string;
  excludeId?: string;
}
