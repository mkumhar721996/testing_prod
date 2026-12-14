"use client";

import Link from "next/link";
import { useActionState } from "react";
import { EmployeeFields } from "@/components/EmployeeFields";
import { FormAlerts } from "@/components/FormAlerts";
import { emptyFormState, type Department, type Employee, type EmployeeSummary, type FormState } from "@/lib/employees";
import { updateEmployee } from "./actions";

interface Props {
  employee: Employee;
  departments: Department[];
  managers: Pick<EmployeeSummary, "id" | "name">[];
  initialState?: FormState;
}

export function EditEmployeeForm({ employee, departments, managers, initialState = emptyFormState }: Props) {
  const [state, action, pending] = useActionState(updateEmployee.bind(null, employee.id), initialState);
  const values = Object.keys(state.values).length
    ? state.values
    : {
        name: employee.name,
        workEmail: employee.workEmail,
        workPhone: employee.workPhone ?? "",
        jobTitle: employee.jobTitle,
        department: employee.department,
        managerId: employee.managerId ?? "",
        startDate: employee.startDate,
      };
  return (
    <form action={action} className="card stack" aria-labelledby="h-edit" noValidate>
      <h2 className="text-xl" id="h-edit">
        Edit details
      </h2>
      <FormAlerts state={state} />
      <EmployeeFields idPrefix="x" values={values} errors={state.fieldErrors} departments={departments} managers={managers} grouped={false} />
      <div className="form-actions">
        <button className="btn btn-primary" type="submit" disabled={pending}>
          Save changes
        </button>
        <Link className="btn btn-ghost" href={`/settings/employees/${employee.id}`}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
