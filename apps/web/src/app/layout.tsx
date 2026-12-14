import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import "../../design/tokens.css";
import "../../design/prototype-utils.css";
import "./dashboard.css";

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
