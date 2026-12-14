"use client";

import Link from "next/link";
import { useActionState } from "react";
import { EmployeeFields } from "@/components/EmployeeFields";
import { FormAlerts } from "@/components/FormAlerts";
import { emptyFormState, type Department, type EmployeeSummary, type FormState } from "@/lib/employees";
import { createEmployee } from "./actions";

interface Props {
  departments: Department[];
  managers: Pick<EmployeeSummary, "id" | "name">[];
  /** Test seam: render a given state without running the action. */
  initialState?: FormState;
}

export function NewEmployeeForm({ departments, managers, initialState = emptyFormState }: Props) {
  const [state, action, pending] = useActionState(createEmployee, initialState);
  return (
    <>
      <FormAlerts state={state} />
      <form action={action} className="stack-lg" noValidate>
        <EmployeeFields idPrefix="f" values={state.values} errors={state.fieldErrors} departments={departments} managers={managers} />
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={pending}>
            {pending ? "Creating record" : "Create record"}
          </button>
          <Link className="btn btn-ghost" href="/settings/employees">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
