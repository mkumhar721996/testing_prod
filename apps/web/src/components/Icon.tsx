export type IconName = "plus" | "trash" | "home";

/** Glyph from the design system's icon sprite (`public/icons.svg`); coloured by `currentColor`. */
export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" aria-hidden="true" focusable="false">
      <use href={`/icons.svg#i-${name}`} />
    </svg>
  );
}
