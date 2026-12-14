import type { ReactNode } from "react";
import "../../design/tokens.css";
import "../../design/prototype-utils.css";
import "./shell.css";

export const metadata = {
  title: "Web App",
  description: "comp_web_app",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
