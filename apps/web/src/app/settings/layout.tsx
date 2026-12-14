import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import "./employees/employees.css";

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return <AppShell current="settings">{children}</AppShell>;
}
