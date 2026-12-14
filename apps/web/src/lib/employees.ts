export interface Department {
  id: number;
  name: string;
}

export interface EmployeeSummary {
  id: string;
  employeeNumber: string;
  name: string;
  workEmail: string;
  jobTitle: string;
  department: string;
  managerId: string | null;
  managerName: string | null;
  startDate: string;
}

export interface Employee extends EmployeeSummary {
  workPhone: string | null;
  departmentId: number;
  status: string;
  updatedAt: string;
  updatedBy: string | null;
}

export type FieldName = "name" | "workEmail" | "jobTitle" | "department" | "managerId" | "startDate";
export type FieldErrors = Partial<Record<FieldName, string>>;

export const FIELD_MESSAGES: Record<FieldName, string> = {
  name: "Enter the employee's full name.",
  workEmail: "Enter a work email, such as name@example.com.",
  jobTitle: "Enter a job title.",
  department: "Select a department.",
  managerId: "Select a manager.",
  startDate: "Enter a start date.",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/** "2024-01-15" -> "15 Jan 2024". Formatted by hand so server and browser agree. */
export function formatStartDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** Map the API's 422 `fields` to the prototype's per-field messages. */
export function fieldErrorsFrom422(body: unknown): FieldErrors {
  const fields = (body as { fields?: Record<string, unknown> } | null)?.fields ?? {};
  const out: FieldErrors = {};
  for (const key of Object.keys(FIELD_MESSAGES) as FieldName[]) {
    if (key in fields) out[key] = FIELD_MESSAGES[key];
  }
  return out;
}

export interface DuplicateRef {
  id: string;
  employeeNumber: string;
  name: string;
}

export interface FormState {
  values: Record<string, string>;
  fieldErrors: FieldErrors;
  invalid: boolean;
  duplicate: DuplicateRef | null;
  failed: boolean;
}

export const emptyFormState: FormState = { values: {}, fieldErrors: {}, invalid: false, duplicate: null, failed: false };

export function readEmployeeForm(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of ["name", "workEmail", "workPhone", "jobTitle", "department", "managerId", "startDate"]) {
    out[key] = String(formData.get(key) ?? "");
  }
  return out;
}
