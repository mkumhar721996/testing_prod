import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

// Only Overview leads anywhere yet; the other entries are inert placeholders of the shell.
const NAV: { id: string; label: string; icon: IconName; href?: string }[] = [
  { id: "overview", label: "Overview", icon: "home", href: "/" },
  { id: "boards", label: "Boards", icon: "kanban" },
  { id: "my-tasks", label: "My tasks", icon: "check" },
  { id: "settings", label: "Settings", icon: "sliders" },
];

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell" data-shell="sidebar">
      <nav id="app-nav" className="app-nav" aria-label="Main" hidden>
        <Link className="app-brand" href="/">
          <span className="app-brand-mark" aria-hidden="true">M</span>
          <span>Market dashboard</span>
        </Link>
        {NAV.map((item) => {
          const content = (
            <>
              <Icon name={item.icon} />
              <span className="app-nav-label">{item.label}</span>
            </>
          );
          return item.href ? (
            <Link key={item.id} className="app-nav-item" href={item.href} aria-current="page">
              {content}
            </Link>
          ) : (
            <a key={item.id} className="app-nav-item" href="#">
              {content}
            </a>
          );
        })}
      </nav>
      <div className="app-main">
        <header className="app-header">
          <div className="app-header-spacer" />
          <button className="btn btn-ghost btn-icon" type="button" aria-label="Search">
            <Icon name="search" />
          </button>
          <button className="btn btn-ghost btn-icon" type="button" aria-label="Alerts">
            <Icon name="bell" />
          </button>
          <span className="avatar" aria-hidden="true">AB</span>
        </header>
        <main className="app-content">{children}</main>
        <footer className="app-footer">Product name · Help · Privacy</footer>
      </div>
    </div>
  );
}
