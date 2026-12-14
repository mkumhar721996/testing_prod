import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import { MenuButton } from "./MenuButton";

export const NAV_ITEMS: { key: string; label: string; icon: IconName; href: string }[] = [
  { key: "overview", label: "Overview", icon: "home", href: "/" },
  { key: "boards", label: "Boards", icon: "kanban", href: "/boards" },
  { key: "my-tasks", label: "My tasks", icon: "check", href: "/my-tasks" },
  { key: "settings", label: "Settings", icon: "sliders", href: "/settings/employees" },
];

export function AppShell({ current, children }: { current: string; children: ReactNode }) {
  return (
    <div className="app-shell" data-shell="sidebar">
      <nav id="app-nav" className="app-nav" aria-label="Main" hidden>
        <a className="app-brand" href="/">
          <span className="app-brand-mark" aria-hidden="true">
            P
          </span>
          <span>Product</span>
        </a>
        {NAV_ITEMS.map((item) => (
          <a
            key={item.key}
            className="app-nav-item"
            href={item.href}
            data-nav-key={item.key}
            aria-current={item.key === current ? "page" : undefined}
          >
            <Icon name={item.icon} />
            <span className="app-nav-label">{item.label}</span>
          </a>
        ))}
      </nav>
      <div className="app-main">
        <header className="app-header">
          <MenuButton />
          <div className="app-header-spacer" />
          <button className="btn btn-ghost btn-icon" type="button" aria-label="Search">
            <Icon name="search" />
          </button>
          <button className="btn btn-ghost btn-icon" type="button" aria-label="Alerts">
            <Icon name="bell" />
          </button>
        </header>
        <main className="app-content">{children}</main>
        <footer className="app-footer">Product · Help · Privacy</footer>
      </div>
    </div>
  );
}
