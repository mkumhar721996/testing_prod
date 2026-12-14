import Link from "next/link";
import type { EmployeeSummary } from "@/lib/employees";
import { EmployeeTable } from "./EmployeeTable";
import { Icon } from "./Icon";

function AddEmployee() {
  return (
    <Link className="btn btn-primary" href="/settings/employees/new">
      <Icon name="plus" />
      Add employee
    </Link>
  );
}

/** The Employee records screen. Creation is by hand only: there is deliberately no bulk control. */
export function EmployeeRecords({ rows, q }: { rows: EmployeeSummary[]; q?: string }) {
  return (
    <div className="page" data-layout="table">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <span>Settings</span>
        <span aria-current="page">Employee records</span>
      </nav>
      <div className="page-header">
        <h1 className="page-title">Employee records</h1>
        <div className="page-actions">
          <AddEmployee />
        </div>
      </div>
      <div className="page-body stack">
        <div className="toolbar">
          <form action="/settings/employees" role="search" style={{ flex: 1 }}>
            <input
              className="input"
              name="q"
              type="search"
              aria-label="Search employees"
              placeholder="Search by name, email or id"
              defaultValue={q}
            />
          </form>
          <span className="text-muted text-sm">{rows.length === 1 ? "1 record" : `${rows.length} records`}</span>
        </div>
        {rows.length > 0 ? (
          <EmployeeTable rows={rows} />
        ) : q ? (
          <div className="empty-state">
            <h2>No records match “{q}”</h2>
            <p>Check the spelling, or search by work email or employee id.</p>
          </div>
        ) : (
          <div className="empty-state">
            <h2>No employee records yet</h2>
            <p>Add the first employee with their personal and job details. Each person has one record.</p>
            <AddEmployee />
          </div>
        )}
      </div>
    </div>
  );
}
