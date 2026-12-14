import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "Web App",
  description: "comp_web_app",
};

// The design system's icon sprite, rendered once so `<use href="#i-name"/>` resolves on every page.
const iconSprite = readFileSync(join(process.cwd(), "design", "icons.svg"), "utf8").replace(/^<\?xml[^>]*\?>/, "");

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div hidden dangerouslySetInnerHTML={{ __html: iconSprite }} />
        {children}
      </body>
    </html>
  );
}
