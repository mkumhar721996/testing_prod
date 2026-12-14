import Link from "next/link";
import { formatStartDate, initials, type EmployeeSummary } from "@/lib/employees";

export function EmployeeTable({ rows }: { rows: EmployeeSummary[] }) {
  return (
    <div className="table-wrap">
      <table className="table" aria-label="Employee records">
        <thead>
          <tr>
            <th scope="col">Employee</th>
            <th scope="col">Id</th>
            <th scope="col">Job title</th>
            <th scope="col">Department</th>
            <th scope="col">Manager</th>
            <th scope="col">Start date</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.id}>
              <td>
                <div className="who">
                  <span className="avatar" aria-hidden="true">
                    {initials(e.name)}
                  </span>
                  <Link href={`/settings/employees/${e.id}`}>{e.name}</Link>
                </div>
              </td>
              <td className="id-cell">{e.employeeNumber}</td>
              <td>{e.jobTitle}</td>
              <td>{e.department}</td>
              <td>{e.managerName ?? "—"}</td>
              <td>{formatStartDate(e.startDate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
