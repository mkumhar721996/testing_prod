import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EmployeeRecords } from "@/components/EmployeeRecords";
import { EmployeeTable } from "@/components/EmployeeTable";
import { EmployeeDetails } from "@/app/settings/employees/[id]/EmployeeDetails";
import { NewEmployeeForm } from "@/app/settings/employees/new/NewEmployeeForm";
import {
  emptyFormState,
  fieldErrorsFrom422,
  formatStartDate,
  initials,
  type Employee,
  type EmployeeSummary,
} from "@/lib/employees";

const rows: EmployeeSummary[] = [
  { id: "id-1", employeeNumber: "EMP-0042", name: "Priya Raman", workEmail: "p@example.com", jobTitle: "Payroll analyst", department: "Finance", managerId: "m", managerName: "Tom Hargreave", startDate: "2023-03-06" },
  { id: "id-2", employeeNumber: "EMP-0088", name: "Tom Hargreave", workEmail: "t@example.com", jobTitle: "Finance manager", department: "Finance", managerId: null, managerName: null, startDate: "2019-09-02" },
];

const employee: Employee = {
  ...rows[0],
  workPhone: "+44 20 7946 0321",
  departmentId: 3,
  status: "Active",
  updatedAt: "2024-12-08T10:00:00.000Z",
  updatedBy: "hr",
};
const departments = [{ id: 3, name: "Finance" }];
const managers = [{ id: "m", name: "Tom Hargreave" }];

describe("helpers", () => {
  it("builds initials and formats dates", () => {
    expect(initials("amara okafor")).toBe("AO");
    expect(formatStartDate("2024-01-15")).toBe("15 Jan 2024");
  });

  it.each([
    ["name", "Enter the employee's full name."],
    ["workEmail", "Enter a work email, such as name@example.com."],
    ["jobTitle", "Enter a job title."],
    ["department", "Select a department."],
    ["managerId", "Select a manager."],
    ["startDate", "Enter a start date."],
  ])("maps a 422 on %s to the prototype message", (field, message) => {
    expect(fieldErrorsFrom422({ code: "validation_failed", fields: { [field]: "x" } })).toEqual({ [field]: message });
  });
});

describe("Employee records screen (AC1, AC4)", () => {
  it("lists each name, id and job title", () => {
    const html = renderToString(<EmployeeTable rows={rows} />);
    for (const r of rows) {
      expect(html).toContain(r.name);
      expect(html).toContain(r.employeeNumber);
      expect(html).toContain(r.jobTitle);
    }
  });

  it("offers Add employee and no import control", () => {
    for (const list of [rows, []]) {
      const html = renderToString(<EmployeeRecords rows={list} />);
      expect(html).toContain("Add employee");
      expect(html.toLowerCase()).not.toContain("import");
    }
  });

  it("shows the empty state", () => {
    expect(renderToString(<EmployeeRecords rows={[]} />)).toContain("No employee records yet");
  });
});

describe("Employee record screen (AC2, AC3)", () => {
  it("shows HR an Edit details button", () => {
    const html = renderToString(<EmployeeDetails employee={employee} canEdit />);
    expect(html).toContain("Edit details");
    expect(html).not.toContain("Only HR can change job details.");
  });

  it("shows the edit form fields to HR when editing", () => {
    const html = renderToString(<EmployeeDetails employee={employee} canEdit editing departments={departments} managers={managers} />);
    for (const label of ["Full name", "Work email", "Work phone", "Start date", "Job title", "Department", "Manager"]) {
      expect(html).toContain(label);
    }
    expect(html).toContain("Save changes");
  });

  it("locks job details for a non-HR user", () => {
    const html = renderToString(<EmployeeDetails employee={employee} canEdit={false} />);
    expect(html).toContain("Only HR can change job details.");
    expect(html).toContain("disabled");
    expect(html).toContain("Locked");
    expect(html).not.toContain("Edit details");
  });
});

describe("New employee form (AC5, AC6)", () => {
  it("renders each field error beside its input", () => {
    const fieldErrors = fieldErrorsFrom422({
      fields: { name: 1, workEmail: 1, jobTitle: 1, department: 1, managerId: 1, startDate: 1 },
    });
    const html = renderToString(
      <NewEmployeeForm departments={departments} managers={managers} initialState={{ ...emptyFormState, invalid: true, fieldErrors }} />,
    );
    expect(html).toContain("The record wasn&#x27;t saved.");
    expect(html).toContain("Enter the employee&#x27;s full name.");
    expect(html).toContain("Select a manager.");
    expect(html.match(/aria-invalid="true"/g)).toHaveLength(6);
  });

  it("names the existing record on a duplicate", () => {
    const html = renderToString(
      <NewEmployeeForm
        departments={departments}
        managers={managers}
        initialState={{ ...emptyFormState, duplicate: { id: "id-1", employeeNumber: "EMP-0042", name: "Priya Raman" } }}
      />,
    );
    expect(html).toContain("already has a record");
    expect(html).toContain('href="/settings/employees/id-1"');
    expect(html).toContain("EMP-0042");
  });
});
