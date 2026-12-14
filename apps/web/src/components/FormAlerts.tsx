import Link from "next/link";
import type { FormState } from "@/lib/employees";

export function FormAlerts({ state }: { state: FormState }) {
  const count = Object.keys(state.fieldErrors).length;
  return (
    <>
      {state.invalid && (
        <div className="alert alert-danger" role="alert">
          <div>
            <strong>The record wasn&apos;t saved.</strong>{" "}
            {count > 0 ? `Fill in the ${count} required ${count === 1 ? "field" : "fields"} marked below, then save again.` : "Check the details below, then save again."}
          </div>
        </div>
      )}
      {state.duplicate && (
        <div className="alert alert-danger" role="alert">
          <div>
            <strong>The record wasn&apos;t created.</strong> {state.duplicate.name} already has a record:{" "}
            <Link href={`/settings/employees/${state.duplicate.id}`}>
              <span className="id-cell">{state.duplicate.employeeNumber}</span>
            </Link>
            . Open it to make changes instead.
          </div>
        </div>
      )}
      {state.failed && (
        <div className="alert alert-danger" role="alert">
          <div>
            <strong>We couldn&apos;t save the record.</strong> Try again in a moment. Nothing was changed.
          </div>
        </div>
      )}
    </>
  );
}
