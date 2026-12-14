"use server";

import { redirect } from "next/navigation";
import { saveEmployee } from "@/lib/api";
import { readEmployeeForm, type FormState } from "@/lib/employees";

export async function createEmployee(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await saveEmployee("POST", "/employees", readEmployeeForm(formData));
  if ("state" in result) return result.state;
  redirect(`/settings/employees/${result.employee.id}?toast=created`);
}
