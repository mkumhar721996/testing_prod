import { notFound } from "next/navigation";
import { currentRole, getEmployee, listDepartments, listEmployees } from "@/lib/api";
import { EmployeeDetails } from "./EmployeeDetails";

const TOASTS: Record<string, (name: string) => string> = {
  created: (name) => `Record created for ${name}`,
  saved: () => "Changes saved",
};

const ROLE_LABELS = { hr_admin: "HR admin", manager: "manager", employee: "member of staff" } as const;

export default async function EmployeePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ edit?: string; toast?: string }>;
}) {
  const [{ id }, { edit, toast }] = await Promise.all([params, searchParams]);
  const [employee, role] = await Promise.all([getEmployee(id), currentRole()]);
  if (!employee) notFound();

  const canEdit = role === "hr_admin";
  const editing = canEdit && edit === "1";
  const [departments, everyone] = editing ? await Promise.all([listDepartments(), listEmployees()]) : [[], []];
  const message = toast ? TOASTS[toast]?.(employee.name) : undefined;

  return (
    <>
      <EmployeeDetails
        employee={employee}
        canEdit={canEdit}
        editing={editing}
        departments={departments}
        managers={everyone.filter((m) => m.id !== employee.id)}
        roleLabel={ROLE_LABELS[role]}
      />
      {message && (
        <div className="toast" role="status">
          <span>{message}</span>
        </div>
      )}
    </>
  );
}
