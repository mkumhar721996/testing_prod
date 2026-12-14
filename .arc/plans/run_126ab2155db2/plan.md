summary: |
  Build the approved "Trip itinerary" screen (prototype TESTING-PROD-STORY-021-design.html) as a Next.js page in apps/web, backed by real Web API endpoints in apps/api (Fastify) that serve the trip "Lisbon and Porto" and accept new activities. The screen shows the heading/subtitle, summary stats, type filter chips with a live count, one kanban column per day, a Share trip toast, an Add activity modal with validation, and the loading, empty and error states. Work is test-first: Vitest for the API and for the web components/logic, Playwright for the end-to-end flow.
scope:
  - description: |
      API: trip domain and routes. Add a trip repository (interface plus in-memory implementation seeded with the prototype's Lisbon and Porto trip: 4 days, 9 activities) and two routes registered from buildApp().
      Signatures:
      ```ts
      export type ActivityKind = 'Flight' | 'Stay' | 'Sight' | 'Food' | 'Transport';
      export interface Activity { id: string; title: string; time: string; kind: ActivityKind; cost: number; done: boolean }
      export interface TripDay { label: string; date: string; activities: Activity[] }
      export interface Trip { id: string; name: string; dates: string; travellers: string[]; budget: number; spent: number; days: TripDay[] }
      export interface TripRepository { getTrip(id: string): Promise<Trip | undefined>; addActivity(id: string, dayIndex: number, input: NewActivity): Promise<Activity | undefined> }
      export function buildApp(opts?: { trips?: TripRepository }): FastifyInstance
      ```
      Routes: GET /trips/:id returns the Trip (404 when unknown); POST /trips/:id/activities with body { title, dayIndex, time, kind } returns 201 with the Activity, 400 with { message } when title is blank after trim (schema-validated), 404 for unknown trip or day.
    files:
      - apps/api/src/trips/types.ts
      - apps/api/src/trips/repository.ts
      - apps/api/src/trips/routes.ts
      - apps/api/src/app.ts
      - apps/api/test/trips.test.ts
    rationale: apps/api/src/server.ts calls buildApp() with no arguments and stays unchanged, because the new opts parameter is optional and defaults to the seeded in-memory repository; /health is untouched. ADR-0002 keeps business logic and data access in the Web API as REST; ADR-0001 forbids the web app from owning the data. The screen needs real data, not the prototype's inline JSON.
  - description: |
      Web: load the design system once. Import apps/web/design/tokens.css and apps/web/design/prototype-utils.css (defines .page, .page-header, .breadcrumb, .stat, .progress, .chip, .kanban, .kanban-col, .card, .badge, .modal, .toast, .alert, .empty-state, .skeleton, .field-error, .btn, .input) in a global stylesheet imported from layout.tsx. layout.tsx today imports no CSS (read: apps/web/src/app/layout.tsx), so this is new. Copy icons.svg sprite use: render the sprite inline once in the layout so `<use href="#i-users"/>` resolves. Prototype-only classes (.day-list, .activity, .activity-meta, .trip-summary, .days-scroll, .day-col, .col-head, .skeleton-card, .skeleton-title, .wrap, .activity-id) are defined in a trip stylesheet using only tokens (--space-*, --density-padding, --density-gap, --radius-card, --font-family-mono).
    files:
      - apps/web/src/app/globals.css
      - apps/web/src/app/layout.tsx
      - apps/web/src/app/trips/trip.css
    rationale: Tokens are not loaded by the app yet; the prototype's classes come from prototype-utils.css and the page-local inline style block.
  - description: |
      Web: pure logic and API client. filterDays(days, filter) and countActivities(days) (AC 2-4), kindBadge map (Flight badge-info, Stay badge-primary, Sight badge-success, Food badge-warning, Transport badge), formatMoney (EUR), and a client calling the Web API (GET /trips/:id, POST /trips/:id/activities) with base URL from NEXT_PUBLIC_API_URL.
      ```ts
      export type Filter = 'all' | ActivityKind;
      export function filterDays(days: TripDay[], filter: Filter): TripDay[]
      export function countActivities(days: TripDay[]): number
      export function countLabel(n: number): string // "1 activity" | "9 activities"
      ```
    files:
      - apps/web/src/lib/trip.ts
      - apps/web/src/lib/trip-api.ts
    rationale: Keeps filtering/count testable without the DOM and keeps all data access going through the API (ADR-0001).
  - description: |
      Web: Trip itinerary screen at route /trips/[id] (page template "kanban" inside the project shell, nav key boards). Client component TripItinerary with state machine loading | error | empty | default (starts at loading; Try again sets loading and refetches). Elements from the prototype: breadcrumb (Boards / Trips / current "Lisbon and Porto"); h1.page-title with trip name; subtitle "12–16 May, 2 travellers: Amara Okafor and Tomás Ribeiro"; Share trip button (.btn-secondary, #i-users) and Add activity button (.btn-primary, #i-plus); three .stat cards (Days, Activities, "Spent of €1,850" with .progress role=progressbar); toolbar with chip group All / Sights / Food / Transport (aria-pressed) and a role=status count; .days-scroll region holding .kanban with one section.kanban-col.day-col per day, each activity a .card.activity with kind .badge, optional Done badge, title, clock icon + time, tag icon + cost when non-zero, mono id; empty day text "Nothing planned. Add an activity for this day."; skeleton columns for loading; .alert-danger "We could not load this trip" with Try again (.btn-secondary .btn-sm); .empty-state h2 "No activities planned yet" with "Add an activity" button when the trip has zero activities. Share trip calls a toast with "Link to {trip name} copied" (and writes the URL to navigator.clipboard when available). Add activity modal (role=dialog, aria-modal, labelled by "Add activity"): Activity input, Day select, Time (default 10:00), Type select; blank name shows .field-error "Enter a name for this activity." (aria-invalid, focus on input) and the dialog stays open; valid submit POSTs, closes the dialog, resets the filter to All, shows toast "Activity added to Day N", and the activity appears in that day column; Cancel closes and clears the error. Toast is role=status. Breadcrumb Boards/Trips links are not part of this item: they show a toast "Boards and Trips are not part of this design" as in the prototype. Icons only from the sprite (users, plus, clock, tag), aria-hidden.
      Styling uses tokens only: --color-*, --space-*, --density-padding, --density-gap, --radius-card, --font-family-mono, --font-size-*, --motion-*.
    files:
      - apps/web/src/app/trips/[id]/page.tsx
      - apps/web/src/app/trips/_components/TripItinerary.tsx
      - apps/web/src/app/trips/_components/ActivityCard.tsx
      - apps/web/src/app/trips/_components/AddActivityDialog.tsx
      - apps/web/src/app/trips/_components/Toast.tsx
    rationale: Implements every state and interaction in the approved prototype for ACs 1-13.
  - description: |
      Test tooling for components: add @testing-library/react, @testing-library/user-event, @testing-library/jest-dom and jsdom as devDependencies; component tests opt into jsdom via a `// @vitest-environment jsdom` docblock so the existing node-environment tests are untouched. Add the API URL to the Playwright run (webServer for api and web) and an e2e spec.
    files:
      - apps/web/package.json
      - apps/web/vitest.config.ts
      - apps/web/playwright.config.ts
      - apps/web/tests/e2e/trip-itinerary.spec.ts
    rationale: Existing vitest config uses environment node and no DOM library; ACs are interaction behaviours.
tests:
  - |
    API (apps/api/test/trips.test.ts, written first, red until routes exist). AC 1 data:
    ```ts
    const res = await app.inject({ method: 'GET', url: '/trips/lisbon-porto' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ name: 'Lisbon and Porto', dates: '12–16 May', travellers: ['Amara Okafor', 'Tomás Ribeiro'] });
    ```
  - |
    API AC 6/7: blank name is rejected and nothing is stored:
    ```ts
    const res = await app.inject({ method: 'POST', url: '/trips/lisbon-porto/activities', payload: { title: '   ', dayIndex: 1, time: '10:00', kind: 'Sight' } });
    expect(res.statusCode).toBe(400);
    ```
  - |
    API AC 8-10: valid add lands in Day 2:
    ```ts
    expect(res.statusCode).toBe(201);
    const trip = (await app.inject({ method: 'GET', url: '/trips/lisbon-porto' })).json();
    expect(trip.days[1].activities.map((a: any) => a.title)).toContain('Visit LX Factory');
    ```
  - |
    AC 1 (web, tests/unit/trip-itinerary.test.tsx, jsdom, fetch mocked with the Lisbon trip): `expect(await screen.findByRole('heading', { level: 1, name: 'Lisbon and Porto' })).toBeTruthy(); expect(screen.getByText('12–16 May, 2 travellers: Amara Okafor and Tomás Ribeiro')).toBeTruthy();`
  - |
    AC 2 (filter to Sights): after `await user.click(screen.getByRole('button', { name: 'Sights' }))`, `expect(screen.queryByText('Dinner at Time Out Market')).toBeNull(); expect(screen.getByText('Belém Tower and pastéis de Belém')).toBeTruthy();` plus a pure test `filterDays(days, 'Sight').every(d => d.activities.every(a => a.kind === 'Sight'))`.
  - |
    AC 3 (All restores): click Sights then All, `expect(screen.getByText('Dinner at Time Out Market')).toBeTruthy(); expect(screen.getByText('9 activities')).toBeTruthy();`
  - |
    AC 4 (count follows filter): after clicking Sights, `expect(screen.getByText('2 activities')).toBeTruthy()` (the seed has 2 Sights, TRIP-103 and TRIP-104); unit test `expect(countLabel(1)).toBe('1 activity')`.
  - |
    AC 5 (share): `await user.click(screen.getByRole('button', { name: 'Share trip' })); expect(await screen.findByText('Link to Lisbon and Porto copied')).toBeTruthy();`
  - |
    AC 6/7 (empty name): open the dialog, click the dialog's Add activity button, `expect(screen.getByText('Enter a name for this activity.')).toBeTruthy(); expect(screen.getByRole('dialog')).toBeTruthy(); expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining('/activities'), expect.objectContaining({ method: 'POST' }));`
  - |
    AC 8/9/10 (valid add to Day 2): type 'Visit LX Factory', select 'Day 2', submit; `await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull()); expect(await screen.findByText('Activity added to Day 2')).toBeTruthy(); expect(within(screen.getByRole('region', { name: 'Day 2' })).getByText('Visit LX Factory')).toBeTruthy();`
  - |
    AC 11 (cancel): open dialog, `await user.click(screen.getByRole('button', { name: 'Cancel' })); expect(screen.queryByRole('dialog')).toBeNull();`
  - |
    AC 12 (error then retry): fetch rejects once; `expect(await screen.findByRole('alert')).toBeTruthy(); await user.click(screen.getByRole('button', { name: 'Try again' })); expect(screen.getByLabelText('Loading trip days')).toBeTruthy();`
  - |
    AC 13 (empty): fetch returns a trip whose days have no activities; `expect(await screen.findByRole('heading', { name: 'No activities planned yet' })).toBeTruthy();`
  - |
    E2E (Playwright, apps/web/tests/e2e/trip-itinerary.spec.ts) covering the happy path against the running api and web: open /trips/lisbon-porto, `await expect(page.getByRole('heading', { name: 'Lisbon and Porto' })).toBeVisible()`, filter Sights, share trip toast, add activity to Day 2 and see it in the Day 2 column (ADR-0008).
  - |
    Narrow commands: `(cd apps/api && npx vitest run test/trips.test.ts)` and `(cd apps/web && npx vitest run tests/unit/trip-itinerary.test.tsx tests/unit/trip.test.ts)`.
assumptions_or_open_questions:
  - |
    The attachment design-v2 (2).html and the tracker-linked design-v9 (2) are mockups only; I read the approved prototype and its handoff, not the original attachment file, and design-pack.json has no annotated elements or component map (coverage 0), so components are taken from the prototype's class names and apps/web/design/prototype-utils.css.
  - |
    AC 4 wording says the count reads "the number of activities shown"; the prototype format "N activities" / "1 activity" is used. The seed has 2 Sight activities (TRIP-103, TRIP-104), so the Sights count is 2.
  - |
    Prototype says "Spent of €1,850 / €1,240" at 67% progress; the plan serves budget and spent from the API as stored values, not derived from activity costs (the seed costs sum to 136, which does not equal 1,240).
  - |
    The prototype shell (sidebar, header) is not yet in apps/web; layout.tsx has no shell. Building the app-shell from apps/web/design/app-shell.html is not in the ACs and is left out; the page renders its content inside the existing layout. Confirm whether the shell is expected in this story.
  - |
    Prototype's breadcrumb Boards/Trips links show a placeholder toast because those pages are not part of this item; kept as designed.
  - |
    Prototype advisory: chips (28px) and breadcrumb links are under the 36px touch target; production uses --control-height-md min-height for chips and breadcrumb links.
open_questions:
  - question: Where should trip data be stored in this story?
    options:
      - In-memory repository seeded with the Lisbon trip
      - PostgreSQL table with migration and seed
    recommendation: In-memory repository seeded with the Lisbon trip
    rationale: The repo has no database, migration tooling or Testcontainers setup yet (apps/api has only a health route). Introducing PostgreSQL (ADR-0003) is a larger piece of work than this story's ACs; the repository interface lets it be swapped in by a follow-up story. Added activities are lost on API restart.
    durable: true
decisions:
  - decision: Web app fetches the trip and posts activities through the Web API only
    rationale: Business logic and data access belong to the API.
    alternatives:
      - Next.js route handlers holding the data
    durable: false
    scope: project-wide
    status: follows
    follows_adr: [ADR-0001, ADR-0002]
    evidence: []
  - decision: Component tests use jsdom via a per-file docblock with Testing Library
    rationale: Leaves the existing node-environment tests unchanged while allowing interaction tests.
    alternatives:
      - Switch the global vitest environment to jsdom
    durable: false
    scope: web
    status: proposed
    evidence: []
  - decision: Seed trip id is the slug lisbon-porto and the page route is /trips/[id]
    rationale: No existing route matches; ids in the prototype (TRIP-101..) are activity ids.
    alternatives:
      - A single hard-coded /itinerary route
    durable: false
    scope: web
    status: proposed
    evidence: []
estimated_points: 5
package_dependencies:
  - name: "@testing-library/react"
    version: "^16.1.0"
    ecosystem: npm
    rationale: Render and query the itinerary component in interaction tests.
    component_id: comp_web_app
  - name: "@testing-library/user-event"
    version: "^14.5.2"
    ecosystem: npm
    rationale: Simulate clicks and typing for chip, dialog and share tests.
    component_id: comp_web_app
  - name: jsdom
    version: "^25.0.1"
    ecosystem: npm
    rationale: DOM environment for component tests under Vitest.
    component_id: comp_web_app
notes: |
  ### Data & rollout
  None — no database exists yet; trips live in an in-memory repository seeded at startup, so there are no migrations, stored rows or backfill. One new setting: NEXT_PUBLIC_API_URL for the web app (default http://localhost:3000 style local API URL, documented in apps/web/README or .env.example if present); no provisioning. Deploy API before web; rollback is leaving the routes unused. A PostgreSQL-backed repository (ADR-0003) is the follow-up.

  Design source: TESTING-PROD-STORY-021-design.html (handoff copy read). Layout: kanban page template; tokens come from apps/web/design/tokens.css; classes from apps/web/design/prototype-utils.css.

  ```mermaid
  flowchart TD
    layout[apps/web/src/app/layout.tsx] --> page[trips/id/page.tsx]
    page --> itin[TripItinerary.tsx]
    itin --> logic[lib/trip.ts]
    itin --> client[lib/trip-api.ts]
    client -->|HTTP| routes[api/src/trips/routes.ts]
    routes --> repo[api/src/trips/repository.ts]
    app[api/src/app.ts] --> routes
    classDef touched fill:#f96,color:#000
    class layout,page,itin,logic,client,routes,repo,app touched
  ```
review_focus: |
  IN: the trip itinerary page with all four states, filter/count, share toast, add-activity dialog, and the two API routes behind it. OUT: the app shell/sidebar, the Boards and Trips pages, and PostgreSQL persistence (in-memory repository by decision, see open question). Riskiest: the add-activity flow (validation, day index mapping to Day N, filter reset) and loading the design tokens/prototype-utils stylesheet for the first time. Styling must use tokens only.
