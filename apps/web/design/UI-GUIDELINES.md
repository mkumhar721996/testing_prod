# UI guidelines

These rules are generated from this system's design choices (direction **calm**,
palette **Ocean**); they hold for every screen. Tokens are referred to by name; their values
live in `tokens.css`.

## Colour

- Every colour is a semantic token: surfaces (`--color-bg`, `--color-surface`,
  `--color-surface-subtle`), text (`--color-fg`, `--color-fg-muted`, `--color-fg-faint`), the brand
  (`--color-primary`, with `--color-on-primary` on it), borders and the status roles. A literal
  colour in a screen breaks dark mode, which swaps only the tokens.
- Status is a role, never a hue: success, warning, danger and info each come as a strong colour, a
  text colour and a soft fill (`--color-danger`, `--color-danger-text`, `--color-danger-soft`).
  Status text goes on its own soft fill, the pairing that is contrast-checked.
- Light and dark are both supported: `tokens.css` follows the system setting and
  `[data-theme="light"]` / `[data-theme="dark"]` pin one. Test a screen in both.
- Charts use `--color-viz-1` to `--color-viz-6` in order, with `--color-on-viz-n` for a label on a
  series; a sixth series is the limit, beyond it group the rest as "Other".

## Typography

- Headings use Inter, body copy Inter, code and ids JetBrains Mono (`--font-family-heading`,
  `--font-family-body`, `--font-family-mono`). The fonts are vendored under `fonts/`; until the
  files are added the declared fallback stack renders.
- Sizes come from the eight-step scale `--font-size-xs` to `--font-size-4xl`: page titles
  `--font-size-3xl`, section headings `--font-size-2xl` or `--font-size-xl`, body `--font-size-md`,
  captions `--font-size-sm`. Skip no more than one step between a title and the text under it.
- Weights are `--font-weight-regular` for text, `--font-weight-medium` for labels and
  `--font-weight-heading` for headings; line height is `--line-height-normal` for text and
  `--line-height-tight` for headings.

## Icons

The icon set is **Outline** (Lucide-style, round caps. The default), drawn at 20px with a 2px stroke: sizes come from `--icon-size-sm`, `--icon-size-md` and `--icon-size-lg`, never a literal.

- Draw an icon with `<svg class="icon"><use href="#i-name"/></svg>` from the sprite in `icons.svg`; it takes the colour of the text around it, so an icon is never given a colour of its own.
- The starter glyphs are `home`, `kanban`, `check`, `cal`, `user`, `users`, `bell`, `search`, `sliders`, `plus`, `filter`, `flag`, `clock`, `tag`, `msg`, `trash`. A screen that needs another asks for a design-system change; it does not draw one-off icons or use emoji.
- An icon-only control (`.btn-icon`) carries an `aria-label` and a tooltip, and only a conventional glyph (search, plus, close, settings) stands without a visible label.
- A decorative icon next to text is `aria-hidden`; a status is never shown by an icon alone, it is paired with text or a `.badge`.
- Licence: Glyph geometry authored for bnts-arc. Style follows Lucide (ISC); no Lucide paths are copied.

## Layout kit

- The shell is **sidebar app shell** (left navigation, header, content); `app-shell.html` is the
  frame and a screen designs only the content inside it. A screen never restyles the shell.
- A screen picks one page template from `layout-templates.html` (this system's default is
  **dashboard grid**: stat cards over a main chart and a side panel), chooses its columns and states, and stays inside
  it. A needed new template is a design-system change, reviewed once.
- Widths and rhythm come from tokens: `.container` follows `--container-sm` to `--container-xl`,
  the page edge is `--page-gutter`, vertical sections sit `--section-gap` apart and related items
  `--density-gap`. Content never grows past `--container-xl`.
- Spacing uses `--space-1` to `--space-10` only. Breakpoints are `--breakpoint-sm` to
  `--breakpoint-xl` (documented values: a media query cannot read a custom property); the shell
  collapses its navigation below 820px behind a menu button.
- Compose pages from the page kit (`.page`, `.page-header`, `.toolbar`, `.page-body`) and the
  layout helpers (`.stack`, `.cluster`, `.grid`, `.split`); do not write a screen's own flex or
  grid rules where one of these does the job.

## Density

- The density is **comfortable** (36 px controls, 44 px rows): controls take `--control-height-md`, table and list rows take `--density-row-height`, cards and panels pad with `--density-padding` and sit `--density-gap` apart. Pick sizes (`.btn-sm`, `.btn-lg`) for hierarchy, never to fix a layout, so the density stays one decision.

## Motion

- Motion is **subtle**: transitions use `--motion-duration-fast`, `--motion-duration-base` or `--motion-duration-slow` with `--motion-easing-standard`, and only on colour, shadow and position. Every animation is switched off under `prefers-reduced-motion`, so none carries information on its own.

## Accessibility

- Text and its background meet WCAG AA in both modes (4.5:1 for text, 3:1 for graphics and the
  focus ring): the pairs above are checked when the system is generated, so use a token pair as
  named and do not tint text or surfaces by hand.
- Focus is always visible: `:focus-visible` draws a ring of `--focus-ring-width` in
  `--color-primary`; do not remove it. A touch target is at least `--control-height-md` tall
  except in dense tables, where the whole row is the target.
- Information never rests on colour alone: a status pairs its colour with text or an icon, and an
  error message sits next to the field that caused it (`.field-error`).

## Content voice

- Plain, reassuring sentences. Say what happened and what to do next; no exclamation marks.
- Sentence case for headings, buttons and labels. A button says the action ("Save changes",
  "Create board"), never "OK" or "Submit"; a destructive one names what goes ("Delete 3 items").
- An empty state says what belongs here and offers the one action that fills it; an error says
  what went wrong in the person's terms and what to try, and never blames them.

<!-- arc:additions (everything below this line is kept on regeneration) -->

## Product navigation and sections

The product is a team task and board tool. The main navigation is the sidebar in `app-shell.html`,
in this order, with these labels and icons (`data-nav-key` in brackets):

- **Overview** (`overview`, `#i-home`): the dashboard grid of stat cards, a main chart and a side
  panel; it is the landing page, so it is first.
- **Boards** (`boards`, `#i-kanban`): the list of boards and each board's kanban view (`.kanban`);
  a board is opened from here, so it never gets its own top-level item.
- **My tasks** (`my-tasks`, `#i-check`): every task assigned to the signed-in person across boards,
  because people look for their own work before a team's.
- **Settings** (`settings`, `#i-sliders`): account, workspace and notification preferences, last
  because it is visited least.

Rules:

- Keep exactly these four items; a new top-level section is a design-system change, because the
  sidebar must stay short enough to scan without grouping.
- The current section carries `aria-current="page"` and uses `--color-primary-soft` with
  `--color-primary-text`; a sub-page (one board, one task) keeps its parent item current and shows
  the path in a `.breadcrumb`, so the person never loses their place.
- Search and Alerts live in the header (`#i-search`, `#i-bell`), not in the sidebar, because they
  apply to every section. The avatar at the end of the header opens the account menu.
- Page titles repeat the nav label (Overview, Boards, My tasks, Settings) or the name of the board
  or task opened from it, so the title always confirms where the person is.
- Below 820px the sidebar sits behind the header menu button; do not add a second, bottom
  navigation, because two navigations compete.

## Imagery and illustration

- The product is data and text first: a screen needs no photography. Do not use stock photos of
  people at desks or hero images, because they add weight and say nothing about the work.
- Illustration is for empty states and first-run screens only, one per screen, drawn in
  `--color-primary` and `--color-primary-soft` with `--color-border` for outlines so it follows
  light and dark; never a literal colour. It sits above the `.empty-state` heading, at most
  `--container-sm` wide.
- Use the calm, flat, outline style of the icon set (round caps, `--icon-stroke-width`): no
  gradients, 3D or mascots, because the direction is calm.
- Avatars are circles (`.avatar`, `--radius-full`) at a 1:1 ratio, `--control-height-md` in lists
  and the header. A person without a photo shows two-letter initials on `--color-primary-soft`
  with `--color-primary-text`; never a generic silhouette, because initials identify the person.
- A stack of assignees shows at most three avatars, then a "+N" avatar, so a card never wraps.
- Board and task attachments that are images render at 16:9 with `object-fit: cover` inside a
  `--radius-card` frame, at most one per card on a board; the full image opens in a `.modal`.
- Every image has `alt` text that describes it, or `alt=""` when it is decorative; while an image
  loads, show a `.skeleton` of the same ratio, so the layout does not shift.
- A workspace or board has no cover image; its identity is its name and the `.app-brand-mark`
  letter, because uploaded covers would break the calm, consistent look.

## Brand wording and voice

- The product is called **Product** in the shell until a name is chosen; always write it as one
  capitalised word, never "the app" or an abbreviation.
- Use the product's own nouns consistently: **board** (not project or workspace view), **task**
  (not ticket or card, except for the visual `.card`), **assignee**, **due date**, **label**,
  **priority**. One word per idea, because mixed terms read as different features.
- Task states read as plain words in a `.badge`: "To do", "In progress", "Done". Overdue is
  "Overdue" with `badge-danger`; the word, never colour alone, carries the meaning.
- Dates are relative within seven days ("Today", "Tomorrow", "Fri") and absolute after that
  ("12 Dec"); times use the person's own format. Counts are numerals ("3 tasks"), and use the mono
  font only for task ids.
- Address the person as "you" and "your tasks"; the product speaks as "we" only for something the
  team did on their behalf ("We saved a draft"), because "we" elsewhere sounds like a company
  talking over the work.
- Empty states are specific: "No tasks assigned to you" with "Create task"; "No boards yet" with
  "Create board". Do not write "Nothing to see here".
- Completion is acknowledged quietly: "Task marked done" in a `.toast`, not a celebration, in line
  with the calm direction.
- Destructive confirmations name the object and the effect: "Delete board 'Roadmap' and its 24
  tasks? This can't be undone." with "Delete board" and "Keep board" as the buttons.
