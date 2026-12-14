import { EmployeeRecords } from "@/components/EmployeeRecords";
import { listEmployees } from "@/lib/api";

export default async function EmployeesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <EmployeeRecords rows={await listEmployees(q)} q={q} />;
}
