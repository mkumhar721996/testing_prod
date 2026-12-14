import { cookies } from "next/headers";
import {
  emptyFormState,
  fieldErrorsFrom422,
  type Department,
  type Employee,
  type EmployeeSummary,
  type FormState,
} from "./employees";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://127.0.0.1:8081";

export type Role = "hr_admin" | "manager" | "employee";

/**
 * The bearer token comes from the per-user session cookie. `API_TOKEN` is a dev/test shortcut only and is
 * ignored in production, so an anonymous visitor never inherits a shared identity (the API answers 401).
 */
async function token(): Promise<string> {
  const session = (await cookies()).get("session")?.value;
  if (session) return session;
  return process.env.NODE_ENV === "production" ? "" : (process.env.API_TOKEN ?? "");
}

/** Reads the role claim for display only; the API verifies the token and enforces permissions. */
export function roleFromToken(jwt: string): Role {
  try {
    const payload = JSON.parse(Buffer.from(jwt.split(".")[1] ?? "", "base64url").toString("utf8"));
    return ["hr_admin", "manager", "employee"].includes(payload.role) ? payload.role : "employee";
  } catch {
    return "employee";
  }
}

export async function currentRole(): Promise<Role> {
  return roleFromToken(await token());
}

async function call(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${API_BASE_URL}${path}`, {
    ...init,
    cache: "no-store",
    headers: { "content-type": "application/json", authorization: `Bearer ${await token()}`, ...init.headers },
  });
}

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`API ${res.status}`);
  return (await res.json()) as T;
}

export async function listEmployees(q?: string): Promise<EmployeeSummary[]> {
  return json(await call(`/employees${q ? `?q=${encodeURIComponent(q)}` : ""}`));
}

export async function getEmployee(id: string): Promise<Employee | null> {
  const res = await call(`/employees/${encodeURIComponent(id)}`);
  if (res.status === 404) return null;
  return json(res);
}

export async function listDepartments(): Promise<Department[]> {
  return json(await call("/departments"));
}

export type SaveResult = { employee: Employee } | { state: FormState };

/** POST or PATCH an employee and translate 422 / 409 into form state. */
export async function saveEmployee(
  method: "POST" | "PATCH",
  path: string,
  values: Record<string, string>,
): Promise<SaveResult> {
  const res = await call(path, { method, body: JSON.stringify(values) });
  if (res.ok) return { employee: (await res.json()) as Employee };
  const body = await res.json().catch(() => null);
  if (res.status === 422) {
    return { state: { ...emptyFormState, values, invalid: true, fieldErrors: fieldErrorsFrom422(body) } };
  }
  if (res.status === 409) return { state: { ...emptyFormState, values, duplicate: body?.existing ?? null } };
  return { state: { ...emptyFormState, values, failed: true } };
}
