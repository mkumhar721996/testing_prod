export type IconName = "home" | "kanban" | "check" | "sliders" | "plus" | "search" | "bell" | "users" | "user";

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`/icons.svg#i-${name}`} />
    </svg>
  );
}
