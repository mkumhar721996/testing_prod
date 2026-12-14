"use client";

import { useState } from "react";

/** Below 820px the sidebar sits behind this button; it toggles the `hidden` attribute on the nav. */
export function MenuButton() {
  const [open, setOpen] = useState(false);
  return (
    <button
      className="btn btn-ghost app-menu"
      type="button"
      aria-controls="app-nav"
      aria-expanded={open}
      onClick={() => {
        const next = !open;
        setOpen(next);
        document.getElementById("app-nav")?.toggleAttribute("hidden", !next);
      }}
    >
      Menu
    </button>
  );
}
