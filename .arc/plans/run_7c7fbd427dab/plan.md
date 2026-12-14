summary: |
  HR admins get one complete employee record per person, created and edited by hand. The Web API (Fastify, ADR-0002/0003) gains a PostgreSQL `employees` table (plus a `departments` reference table), a migration runner, a small auth seam that yields the signed-in actor and role, and REST endpoints: list/search, create, read and update. Create refuses empty required fields (AC6) and a duplicate person with a 409 that names the existing record (AC5). Only `hr_admin` may create or change anything; a non-HR user's attempt to change job title, department or manager gets 403 (AC3). There is no import route or control (AC4). The Web App (Next.js, ADR-0001) gets the three approved screens (Employee records table, New employee form, Employee record split view with read-only/editing states) under Settings, built from the design-system tokens and classes, talking to the API only via server-side fetch.
scope:
  - description: |
      API data layer. Add `pg` and a tiny SQL-file migration runner. Migration `001_employees.sql` creates `departments` (seeded: Customer support, Engineering, Finance, People) and `employees` (id uuid PK, employee_number integer from a sequence shown as `EMP-0042`, name, work_email with a unique index on lower(work_email), work_phone nullable, job_title, department_id FK, manager_id self-FK, start_date date, status default 'Active', created_at, updated_at, updated_by). Name, work_email, job_title, department_id and start_date are NOT NULL. manager_id is nullable in the schema only so a seeded root employee can exist; the API requires it on create. Define the repository interface plus its Postgres and in-memory implementations.
      ```ts
      export interface EmployeeRepository {
        list(q?: string): Promise<EmployeeSummary[]>;
        get(id: string): Promise<Employee | null>;
        findDuplicate(c: { workEmail: string; name: string; startDate: string }): Promise<EmployeeRef | null>;
        create(input: NewEmployee, actorId: string): Promise<Employee>;
        update(id: string, patch: EmployeePatch, actorId: string): Promise<Employee | null>;
        listDepartments(): Promise<string[]>;
      }
      ```
    files:
      - apps/api/package.json
      - apps/api/src/db/pool.ts
      - apps/api/src/db/migrate.ts
      - apps/api/src/db/migrations/001_employees.sql
      - apps/api/src/employees/types.ts
      - apps/api/src/employees/repository.ts
      - apps/api/src/employees/pg-repository.ts
      - apps/api/src/employees/memory-repository.ts
    rationale: |
      ADR-0003: application data lives in PostgreSQL and is written only by the Web API. An interface lets route tests run without Docker while the Pg implementation is covered by Testcontainers.
  - description: |
      API auth seam. A Fastify `onRequest` hook verifies a bearer JWT (HS256, secret from `AUTH_JWT_SECRET`) with `jose` and decorates the request with `actor: { id: string; role: 'hr_admin' | 'manager' | 'employee' }`. Missing or invalid token returns 401. Issuing tokens or login is out of scope. A `requireRole('hr_admin')` helper returns 403.
    files:
      - apps/api/src/auth/actor.ts
      - apps/api/src/auth/plugin.ts
    rationale: |
      AC3 needs a notion of who is signed in and whether they are HR; the repo has no auth today (apps/api/src/app.ts only serves /health).
  - description: |
      API routes, registered from `buildApp(deps?: { employees?: EmployeeRepository })` (default Pg repo; keeps `/health` unauthenticated).
      - GET /employees?q= — any signed-in user; search by name, email or employee number.
      - GET /employees/:id — any signed-in user.
      - GET /departments — any signed-in user.
      - POST /employees — hr_admin only. A `validateNewEmployee` function trims each value and returns 422 `{ code: 'validation_failed', fields: { name?: string, workEmail?: string, jobTitle?: string, department?: string, managerId?: string, startDate?: string } }` when any of the six required fields is empty or whitespace-only, saving nothing. A duplicate (same work email case-insensitively, or same name plus start date) returns 409 `{ code: 'duplicate_employee', existing: { id, employeeNumber, name } }`. Success returns 201 with the record.
      - PATCH /employees/:id — hr_admin may change any personal or job field. Any other role gets 403 `{ code: 'forbidden' }` for a patch (self-service is a later story). A patch that would empty a required field returns 422. A patch that would make the person a duplicate returns 409.
      There is deliberately no import or bulk route (AC4).
      ```ts
      export function buildApp(deps: { employees?: EmployeeRepository } = {}): FastifyInstance
      ```
    files:
      - apps/api/src/app.ts
      - apps/api/src/employees/validation.ts
      - apps/api/src/employees/routes.ts
      - apps/api/src/server.ts
    rationale: |
      ADR-0002: all business logic and validation live in the Web API as REST, so the Web App stays a thin client.
  - description: |
      Provisioning and settings. Add `src/db/seed-root.ts` (idempotent, `INSERT ... ON CONFLICT DO NOTHING`) that creates the first, manager-less employee so the first real record has a valid manager to choose. Add npm scripts `migrate` and `seed:root`. Document `DATABASE_URL` and `AUTH_JWT_SECRET` in the README.
    files:
      - apps/api/src/db/seed-root.ts
      - apps/api/package.json
      - README.md
    rationale: |
      AC6 makes manager required, so an empty database could never take its first record.
  - description: |
      Web: load the design system once and add the shell. In `apps/web/src/app/layout.tsx` import `../../design/tokens.css` and `../../design/prototype-utils.css` (the classes `.page`, `.btn`, `.table`, `.alert`, `.badge`, `.avatar`, `.skeleton`, `.empty-state`, `.field-error`, `.breadcrumb`, `.toast` etc. are all defined in prototype-utils.css). Copy `apps/web/design/icons.svg` to `apps/web/public/icons.svg` and add an `Icon` component (`<svg class="icon" aria-hidden="true"><use href="/icons.svg#i-plus"/></svg>`, sizes via `--icon-size-*`). Add an `AppShell` component (sidebar with Overview, Boards, My tasks, Settings in that order; Settings carries `aria-current="page"` on the HR screens; menu button below 820px), with shell styles taken from the style block of `design/app-shell.html` into `shell.css`, tokens only.
    files:
      - apps/web/src/app/layout.tsx
      - apps/web/src/components/AppShell.tsx
      - apps/web/src/components/Icon.tsx
      - apps/web/src/app/shell.css
      - apps/web/public/icons.svg
    rationale: |
      The app loads no tokens today (layout.tsx has no stylesheet import), so this is the one place they are wired in.
  - description: |
      Web: API client and screens, built from the approved prototype. All fetches are server-side (server components and server actions) against `API_BASE_URL` (default `http://127.0.0.1:8081`), never the database (ADR-0001).
      Screen 1 `/settings/employees` (page template table): breadcrumb Settings / Employee records, h1 "Employee records", a single primary "Add employee" button with the plus icon, a toolbar with a search input ("Search by name, email or id") and a count, a `.table-wrap > .table` with columns Employee (avatar initials + link), Id (mono), Job title, Department, Manager, Start date; states loading (`.skeleton` rows of `--density-row-height`, via `loading.tsx`), empty (`.empty-state` "No employee records yet" with Add employee), error (`.alert.alert-danger` "We couldn't load employee records." with Try again, via `error.tsx`). No import control anywhere.
      Screen 2 `/settings/employees/new` (template form, `.form-page`): fieldsets Personal details (Full name, Work email, Work phone optional) and Job details (Job title, Department select, Manager select, Start date), buttons "Create record" and Cancel. On 422 show `.alert-danger` "The record wasn't saved." and a `.field-error` beside each empty field with `aria-invalid` and `aria-describedby`; on 409 show the "The record wasn't created. {name} already has a record: {EMP-id}" alert linking to the existing record. Success redirects to the new record with a toast "Record created for {name}".
      Screen 3 `/settings/employees/[id]` (template split, `.rec-split` 2fr/1fr from 1024px): header with avatar initials, name and an Active badge. HR sees "Edit details", which switches to the edit form (all seven fields, "Save changes" and Cancel, then toast "Changes saved"). Non-HR sees the `.alert-info` "Only HR can change job details." and the "Your access" card with disabled Job title, Department and Manager inputs and a "Locked" `.badge-warning`; no edit button. The side card shows Employee id, Status and "Last edited {date} by HR".
      Local CSS in `employees.css` covers only the prototype's `.dl`, `.rec-split`, `.col-grid`, `.who` and `.id-cell`, on tokens (`--space-*`, `--density-gap`, `--color-fg-muted`, `--font-family-mono`, `--font-weight-medium`). Pure helpers (`initials`, `formatStartDate`, `fieldErrorsFrom422`) live in `lib/employees.ts`.
    files:
      - apps/web/src/lib/api.ts
      - apps/web/src/lib/employees.ts
      - apps/web/src/app/settings/employees/page.tsx
      - apps/web/src/app/settings/employees/loading.tsx
      - apps/web/src/app/settings/employees/error.tsx
      - apps/web/src/app/settings/employees/employees.css
      - apps/web/src/app/settings/employees/new/page.tsx
      - apps/web/src/app/settings/employees/new/NewEmployeeForm.tsx
      - apps/web/src/app/settings/employees/new/actions.ts
      - apps/web/src/app/settings/employees/[id]/page.tsx
      - apps/web/src/app/settings/employees/[id]/EmployeeDetails.tsx
      - apps/web/src/app/settings/employees/[id]/EditEmployeeForm.tsx
      - apps/web/src/app/settings/employees/[id]/actions.ts
      - apps/web/src/components/EmployeeTable.tsx
    rationale: |
      Covers AC1, AC2, AC3 (read-only state), AC4 and AC5/AC6 messaging, exactly as the approved prototype shows.
tests:
  - |
    AC1 (API, in-memory repo) — apps/api/test/employees.create.test.ts, written first:
    ```ts
    const res = await app.inject({ method: 'POST', url: '/employees', headers: hr, payload: validBody });
    expect(res.statusCode).toBe(201);
    expect((await app.inject({ method: 'GET', url: `/employees/${res.json().id}`, headers: hr })).json().name).toBe(validBody.name);
    ```
    Plus a web test (apps/web/tests/unit/employee-table.test.tsx) that `renderToString(<EmployeeTable rows={rows} />)` contains each name, id and job title.
  - |
    AC2 — apps/api/test/employees.update.test.ts:
    ```ts
    const res = await app.inject({ method: 'PATCH', url: `/employees/${id}`, headers: hr, payload: { jobTitle: 'Senior support lead', workPhone: '+44 20 7946 0000' } });
    expect(res.statusCode).toBe(200);
    expect(res.json().jobTitle).toBe('Senior support lead');
    expect((await get(id)).workPhone).toBe('+44 20 7946 0000');
    ```
    Plus a web unit test that the HR view of EmployeeDetails renders an "Edit details" button and the edit form fields.
  - |
    AC3 — apps/api/test/employees.permissions.test.ts, for each of jobTitle, departmentId and managerId and for the role manager and the role employee:
    ```ts
    const res = await app.inject({ method: 'PATCH', url: `/employees/${id}`, headers: managerHeaders, payload: { [field]: value } });
    expect(res.statusCode).toBe(403);
    expect((await get(id))[field]).toBe(original[field]);
    ```
    Also POST by a non-HR user returns 403, and no token returns 401. Web unit test: EmployeeDetails with `canEdit={false}` contains "Only HR can change job details." and `disabled`, and does not contain "Edit details".
  - |
    AC4 — web: renderToString of the Employee records page contains no `import` control, and an API test asserts that no bulk route exists:
    ```ts
    expect(html.toLowerCase()).not.toContain('import');
    expect((await app.inject({ method: 'POST', url: '/employees/import', headers: hr })).statusCode).toBe(404);
    ```
    Playwright (apps/web/tests/e2e/employees.spec.ts, stub API) asserts `await expect(page.getByText(/import/i)).toHaveCount(0)` on /settings/employees, with the "Add employee" button visible.
  - |
    AC5 — API test: create one employee, then POST again with the same work email in different case, and again with the same name and start date:
    ```ts
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'duplicate_employee', existing: { id: first.id, employeeNumber: first.employeeNumber, name: first.name } });
    expect(await repo.list()).toHaveLength(before);
    ```
    Web unit test: the duplicate alert renders "already has a record" and a link to `/settings/employees/{id}`. Pg integration test checks the unique index on lower(work_email) rejects a concurrent duplicate.
  - |
    AC6 — API test with it.each over name, workEmail, jobTitle, department, managerId and startDate, each set to '' and to '   ':
    ```ts
    expect(res.statusCode).toBe(422);
    expect(res.json().fields).toHaveProperty(field);
    expect(await repo.list()).toHaveLength(before);
    ```
    Web unit test: `fieldErrorsFrom422` maps each field to the prototype's message ("Enter the employee's full name.", "Select a manager." and so on) and NewEmployeeForm renders each beside its input with `aria-invalid="true"`.
  - |
    Data layer (Testcontainers Postgres, apps/api/test/integration/employees.pg.test.ts): the migration applies twice without error, and a row inserted before `seed-root` runs is still readable afterwards. `seed-root` run twice leaves exactly one root row, and the Pg repository passes the same create, update, duplicate and list-search assertions as the in-memory one. Needs Docker, as in the confirmed stack.
decisions:
  - decision: Authorise by role in the Web API with `hr_admin`, `manager` and `employee`, from a verified bearer JWT.
    rationale: AC3 needs the actor's role enforced on the server, and ADR-0002 puts business rules in the API, not the UI.
    alternatives:
      - Hide the controls in the UI only
      - Trust a role header sent by the web app
    durable: true
    evidence:
      - apps/api/src/auth/plugin.ts
      - apps/api/src/employees/routes.ts
    scope: api
    status: proposed
  - decision: Treat a duplicate as the same work email (case-insensitive) or the same name plus start date, returning 409 with the existing record's id, employee number and name.
    rationale: The approved prototype's design plan states this rule, and AC5 needs the error to name the existing record.
    alternatives:
      - Match on email only
    durable: false
    evidence: []
    scope: api
    status: proposed
  - decision: Only hr_admin may update an employee in this story, for personal and job fields alike.
    rationale: AC3 only requires job title, department and manager to be refused, but employee self-service updates belong to a later story, so the safe default is HR-only.
    alternatives:
      - Let non-HR users edit their own personal details now
    durable: false
    evidence: []
    scope: api
    status: proposed
  - decision: Keep departments in a seeded `departments` table and expose them through GET /departments.
    rationale: The design shows a fixed select, and a table lets the API validate the choice with a foreign key.
    alternatives:
      - A constant list compiled into both components
      - Free-text department
    durable: false
    evidence: []
    scope: api
    status: proposed
  - decision: Web screens fetch from the API in server components and server actions only, and the browser never calls the API directly.
    rationale: Keeps the bearer token server-side and follows ADR-0001.
    alternatives:
      - Client-side fetch from the browser
    durable: false
    evidence: []
    scope: web
    status: follows
    follows_adr:
      - ADR-0001
      - ADR-0002
  - decision: Run API route tests against an in-memory repository, and Postgres behaviour in a separate Testcontainers suite.
    rationale: Fast feedback for most assertions, with real PostgreSQL coverage for constraints and migrations.
    alternatives:
      - Testcontainers for every test
    durable: false
    evidence: []
    scope: api
    status: follows
    follows_adr:
      - ADR-0008
open_questions:
  - question: How does a user sign in and how is their HR role known, given the repo has no authentication yet?
    options:
      - Bearer JWT verified in the API with a shared secret; token issuing is a separate story
      - An existing identity provider that I have not been told about
    recommendation: Bearer JWT verified in the API with a shared secret; token issuing is a separate story
    rationale: AC3 needs an enforced role now. A verified-token seam lets the real sign-in plug in later without changing the routes, but the e2e and manual runs need a token minted by a dev script until then.
    durable: true
  - question: How does the first employee get a manager, since every record requires one?
    options:
      - Seed one manager-less root employee, idempotently
      - Allow a manager-less first record
    recommendation: Seed one manager-less root employee, idempotently
    rationale: Keeps AC6 true for every record created through the app; the root's name and email are a provisioning input a person should confirm.
    durable: false
assumptions_or_open_questions:
  - |
    Retention of employee records and documents, including archived leavers, is unanswered (deferred questions from TESTING-PROD-EPIC-010 and CHORE-022). This plan hard-deletes nothing, because no delete or archive is in scope, but it sets no retention rule.
  - |
    Logging of changes to employee records and who can review the log is unanswered. This plan stores only `updated_at` and `updated_by` for the "Last edited ... by HR" line, and builds no audit log or review screen.
  - |
    Backup and recovery expectations, headcount to support and availability targets beyond ADR-0005 (99.5%) are unanswered. No pagination is planned for the list; if headcount is large it needs a follow-up.
  - |
    The design's nav gap: the shell fixes four items and has no People entry, so the HR screens sit under Settings as the prototype does. A proper People section needs a design-system change.
  - |
    The prototype shows `Daniel Osei, a manager` in the read-only card. In production the name and role come from the signed-in actor; the actor's display name needs to be in the token or looked up, which depends on the sign-in answer above.
  - |
    Status is always 'Active' for now; leavers and archiving are not in this story. Employment history, documents and job-change history are other stories (026 and 029 per the prototype's notes) and are not planned.
  - |
    Playwright e2e uses a small stub API started as a second `webServer` (no Docker needed) because a real API needs Postgres; the real API is covered by the Testcontainers suite.
package_dependencies:
  - name: pg
    version: ^8.13.0
    ecosystem: npm
    component_id: comp_web_api
    rationale: PostgreSQL client for the repository and migration runner (ADR-0003).
  - name: "@types/pg"
    version: ^8.11.0
    ecosystem: npm
    component_id: comp_web_api
    rationale: Types for pg.
  - name: jose
    version: ^5.9.0
    ecosystem: npm
    component_id: comp_web_api
    rationale: Verify the bearer JWT that identifies the actor and role.
  - name: testcontainers
    version: ^10.16.0
    ecosystem: npm
    component_id: comp_web_api
    rationale: Core of the confirmed integration-test tooling.
  - name: "@testcontainers/postgresql"
    version: ^10.16.0
    ecosystem: npm
    component_id: comp_web_api
    rationale: Disposable PostgreSQL for the repository and migration tests.
notes: |
  ### Data & rollout
  - **Existing data**: None exists. `001_employees.sql` creates new tables only (no `employees` table is in the repo today), so no existing rows are touched. The Pg integration test still proves rows inserted before `seed-root` stay readable.
  - **Backfill / seed**: `seed-root` inserts the one manager-less root employee with `ON CONFLICT DO NOTHING`, so it is safe to re-run. The departments seed is in the migration and is also conflict-safe. Neither locks a large table.
  - **Settings**: `DATABASE_URL` (no default; the API refuses to start without it outside tests), `AUTH_JWT_SECRET` (no default; same rule), and for the web `API_BASE_URL` (default `http://127.0.0.1:8081`, the base port in `.arc/config/setup.yaml`). Documented in README.md.
  - **Provisioning**: a PostgreSQL database on RDS in eu-west-2 (ADR-0006), a secret for `AUTH_JWT_SECRET`, and the seeded root employee, created by `npm run migrate` then `npm run seed:root`. Deployment config for these is outside this plan. No `.github/workflows/**` files are touched, so nothing is deferred by restriction.
  - **Order and rollback**: migrate, then seed, then deploy the API, then deploy the web app. Rollback is a down script (`001_employees.down.sql` dropping `employees` and `departments`) and, because nothing else reads these tables, leaving them in place is also safe.

  Prototype faithfulness: the design is the approved HTML read in this session. Where it shows inline sample data (five employees, `EMP-0170` ids built client-side, a 300ms fake delay, a "Daniel Osei" persona) none of that is carried over; ids come from the DB sequence and data from the API. The prototype's own advisory findings (small tap targets on name links in the table, no landmark around the screen label) are handled by making the whole row link area at least `--density-row-height` and by rendering the page inside the shell's `main` landmark.

  Existing conventions followed: API tests in `apps/api/test/*.test.ts` using `app.inject` as in `health.test.ts`; web tests in `apps/web/tests/unit` use `renderToString` in a node environment (no DOM library is installed), so interactive behaviour is covered through pure helpers and Playwright.

  ```mermaid
  flowchart TD
    Browser --> Pages["web settings/employees pages"]
    Pages --> Client["web lib/api.ts"]
    Client -->|REST| Routes["api employees/routes.ts"]
    Routes --> Auth["api auth/plugin.ts"]
    Routes --> Validation["api employees/validation.ts"]
    Routes --> Repo["api employees/repository.ts"]
    Repo --> Pg["api pg-repository.ts"]
    Pg --> DB[("PostgreSQL")]
    App["api app.ts"] --> Routes
    Server["api server.ts"] --> App
    Layout["web app/layout.tsx"] --> Pages
    classDef touched fill:#f96,color:#000
    class Pages,Client,Routes,Auth,Validation,Repo,Pg,App,Server,Layout touched
  ```
review_focus: |
  IN: employee create, read, update and search in the API and the three approved screens; HR-only writes with 403 for others; required-field and duplicate refusal. OUT: bulk import, audit log, retention, employment history, documents, self-service, token issuing and login. The riskiest parts are the permission check (it must be enforced in the API, not just hidden in the UI) and the duplicate and validation rules, which have to refuse before anything is written. The root employee seed and HR-only updates (even for personal fields) are deliberate.
estimated_points: 8
