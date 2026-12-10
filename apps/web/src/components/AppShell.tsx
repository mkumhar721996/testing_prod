import type { ReactNode } from "react";

/** Header-link shell: the cart is reached from the header, not a sidebar item. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <div className="app-main">
        <header className="app-header">
          <a className="app-brand" href="/">
            Home
          </a>
          <div className="app-header-spacer" />
          <a className="app-nav-item" href="/cart">
            Cart
          </a>
        </header>
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
