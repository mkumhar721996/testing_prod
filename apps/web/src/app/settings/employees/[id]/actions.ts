"use server";

import { redirect } from "next/navigation";
import { saveEmployee } from "@/lib/api";
import { readEmployeeForm, type FormState } from "@/lib/employees";

export async function updateEmployee(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const result = await saveEmployee("PATCH", `/employees/${encodeURIComponent(id)}`, readEmployeeForm(formData));
  if ("state" in result) return result.state;
  redirect(`/settings/employees/${id}?toast=saved`);
}
