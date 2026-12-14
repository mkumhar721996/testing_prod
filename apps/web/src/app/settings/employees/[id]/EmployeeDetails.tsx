import Link from "next/link";
import { formatStartDate, initials, type Department, type Employee, type EmployeeSummary } from "@/lib/employees";
import { EditEmployeeForm } from "./EditEmployeeForm";

interface Props {
  employee: Employee;
  /** True only for an HR admin; the API enforces the same rule. */
  canEdit: boolean;
  editing?: boolean;
  departments?: Department[];
  managers?: Pick<EmployeeSummary, "id" | "name">[];
  roleLabel?: string;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </>
  );
}

export function EmployeeDetails({ employee: e, canEdit, editing = false, departments = [], managers = [], roleLabel = "member of staff" }: Props) {
  return (
    <div className="page" data-layout="split">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <span>Settings</span>
        <Link href="/settings/employees">Employee records</Link>
        <span aria-current="page">{e.name}</span>
      </nav>
      <div className="page-header">
        <div className="who">
          <span className="avatar" aria-hidden="true">
            {initials(e.name)}
          </span>
          <h1 className="page-title">{e.name}</h1>
          <span className="badge badge-success">{e.status}</span>
        </div>
        {canEdit && !editing && (
          <div className="page-actions">
            <Link className="btn btn-primary" href={`/settings/employees/${e.id}?edit=1`}>
              Edit details
            </Link>
          </div>
        )}
      </div>
      <div className="page-body">
        {!canEdit && (
          <div className="alert alert-info" role="status">
            <div>
              <strong>Only HR can change job details.</strong> You can see job title, department and manager but not edit them. Ask HR to make a change.
            </div>
          </div>
        )}
        <div className="rec-split">
          <div className="stack">
            {canEdit && editing ? (
              <EditEmployeeForm employee={e} departments={departments} managers={managers} />
            ) : (
              <section className="card stack" aria-labelledby="h-pers">
                <h2 className="text-xl" id="h-pers">
                  Personal details
                </h2>
                <dl className="dl">
                  <Row label="Full name">{e.name}</Row>
                  <Row label="Work email">{e.workEmail}</Row>
                  <Row label="Work phone">{e.workPhone ?? "—"}</Row>
                </dl>
                <div className="divider"></div>
                <h2 className="text-xl" id="h-job">
                  Job details
                </h2>
                <dl className="dl">
                  <Row label="Job title">{e.jobTitle}</Row>
                  <Row label="Department">{e.department}</Row>
                  <Row label="Manager">{e.managerName ?? "—"}</Row>
                  <Row label="Start date">{formatStartDate(e.startDate)}</Row>
                </dl>
              </section>
            )}
          </div>
          <aside className="stack">
            <section className="card stack" aria-labelledby="h-rec">
              <h2 className="text-xl" id="h-rec">
                Record
              </h2>
              <dl className="dl" style={{ gridTemplateColumns: "auto 1fr" }}>
                <Row label="Employee id">
                  <span className="id-cell">{e.employeeNumber}</span>
                </Row>
                <Row label="Status">{e.status}</Row>
                <Row label="Last edited">{`${formatStartDate(e.updatedAt)} by HR`}</Row>
              </dl>
            </section>
            {!canEdit && (
              <section className="card stack" aria-labelledby="h-access">
                <h2 className="text-xl" id="h-access">
                  Your access
                </h2>
                <p className="text-muted">You&apos;re signed in as a {roleLabel}. Job title, department and manager are changed by HR only.</p>
                <div className="stack-sm">
                  <label htmlFor="ro-title" className="font-medium">
                    Job title
                  </label>
                  <input className="input" id="ro-title" value={e.jobTitle} disabled readOnly aria-describedby="ro-note" />
                  <label htmlFor="ro-dept" className="font-medium">
                    Department
                  </label>
                  <input className="input" id="ro-dept" value={e.department} disabled readOnly aria-describedby="ro-note" />
                  <label htmlFor="ro-mgr" className="font-medium">
                    Manager
                  </label>
                  <input className="input" id="ro-mgr" value={e.managerName ?? ""} disabled readOnly aria-describedby="ro-note" />
                  <p className="field-hint" id="ro-note">
                    <span className="badge badge-warning">Locked</span> Not permitted for your role.
                  </p>
                </div>
              </section>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
