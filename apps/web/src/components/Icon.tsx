export type IconName = "home" | "search" | "bell" | "plus" | "sliders" | "kanban" | "check";

/** Glyph from the design system's icon sprite; colour follows currentColor. */
export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" aria-hidden="true" focusable="false">
      <use href={`/icons.svg#i-${name}`} />
    </svg>
  );
}
