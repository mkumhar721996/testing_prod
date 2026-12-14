import Link from "next/link";
import { listDepartments, listEmployees } from "@/lib/api";
import { NewEmployeeForm } from "./NewEmployeeForm";

export default async function NewEmployeePage() {
  const [departments, managers] = await Promise.all([listDepartments(), listEmployees()]);
  return (
    <div className="page" data-layout="form">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <span>Settings</span>
        <Link href="/settings/employees">Employee records</Link>
        <span aria-current="page">New employee</span>
      </nav>
      <div className="page-header">
        <h1 className="page-title">New employee</h1>
      </div>
      <div className="page-body form-page">
        <NewEmployeeForm departments={departments} managers={managers} />
      </div>
    </div>
  );
}
