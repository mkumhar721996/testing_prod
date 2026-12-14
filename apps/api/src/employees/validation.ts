export const REQUIRED_FIELDS = ['name', 'workEmail', 'jobTitle', 'department', 'managerId', 'startDate'] as const;
export type RequiredField = (typeof REQUIRED_FIELDS)[number];
export type FieldErrors = Partial<Record<RequiredField, string>>;

export interface FieldValues {
  name: string;
  workEmail: string;
  jobTitle: string;
  department: string;
  managerId: string;
  startDate: string;
  workPhone: string | null;
}

const MESSAGES: Record<RequiredField, string> = {
  name: "Enter the employee's full name.",
  workEmail: 'Enter a work email, such as name@example.com.',
  jobTitle: 'Enter a job title.',
  department: 'Select a department.',
  managerId: 'Select a manager.',
  startDate: 'Enter a start date.',
};

function text(v: unknown): string {
  return typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
}

function fieldError(field: RequiredField, value: string): string | undefined {
  if (!value) return MESSAGES[field];
  if (field === 'workEmail' && !/^[^\s@]+@[^\s@]+$/.test(value)) return MESSAGES[field];
  if (field === 'startDate' && !/^\d{4}-\d{2}-\d{2}$/.test(value)) return MESSAGES[field];
  return undefined;
}

function read(body: unknown): FieldValues {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  return {
    name: text(b.name),
    workEmail: text(b.workEmail),
    jobTitle: text(b.jobTitle),
    department: text(b.department ?? b.departmentId),
    managerId: text(b.managerId),
    startDate: text(b.startDate),
    workPhone: text(b.workPhone) || null,
  };
}

/** Trim every value and report each of the six required fields that is empty or malformed. */
export function validateNewEmployee(body: unknown): { values: FieldValues; fields: FieldErrors } {
  const values = read(body);
  const fields: FieldErrors = {};
  for (const f of REQUIRED_FIELDS) {
    const message = fieldError(f, values[f]);
    if (message) fields[f] = message;
  }
  return { values, fields };
}

/** Validate only the required fields a patch actually carries (an absent key is left unchanged). */
export function validatePatch(body: unknown): { values: Partial<FieldValues>; fields: FieldErrors } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const all = read(body);
  const values: Partial<FieldValues> = {};
  const fields: FieldErrors = {};
  for (const f of REQUIRED_FIELDS) {
    const present = f === 'department' ? 'department' in b || 'departmentId' in b : f in b;
    if (!present) continue;
    const message = fieldError(f, all[f]);
    if (message) fields[f] = message;
    else values[f] = all[f];
  }
  if ('workPhone' in b) values.workPhone = all.workPhone;
  return { values, fields };
}
