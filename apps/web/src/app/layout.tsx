import type { ReactNode } from "react";
import "../../design/tokens.css";
import "../../design/prototype-utils.css";
import "./shell.css";
import { AppShell } from "@/components/AppShell";

export const metadata = {
  title: "Web App",
  description: "comp_web_app",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
