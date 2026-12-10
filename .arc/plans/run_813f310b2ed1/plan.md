summary: |
  Add a server-side cart for signed-in customers. The Web API (Fastify, PostgreSQL) stores one cart per customer
  (`cart_items`), exposes REST endpoints to read, add, change quantity and remove, plus a read-only
  `POST /checkout/check` that blocks payment when an item is unavailable or its price changed and lists the affected
  items. The Web App (Next.js) gets a `/cart` page, an add-to-cart control for a menu item, signed-out redirect to
  sign-in with a safe return to the menu item, and a `/checkout` page that shows the cart plus a clear payment error
  when the customer returns after a failed, declined or abandoned Stripe payment. Payment outcomes never touch the
  cart (project decision: no order is recorded and the cart stays intact). Because the repo is a bare scaffold (health
  route and hello page only), the plan puts sign-in sessions and the menu catalogue behind two small ports so this story
  does not build another story's work.

scope:
  - description: |
      Cart persistence: SQL migration plus a tiny runner. Table `cart_items(customer_id text not null,
      menu_item_id text not null, quantity integer not null check (quantity between 1 and 99),
      unit_price_pence integer not null, created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(), primary key (customer_id, menu_item_id))`.
      `unit_price_pence` is the price the customer saw when adding; it is what checkout compares with the current price.
      No foreign keys, because the customer and menu tables belong to other stories.
      Repository interface:
      ```ts
      export interface CartRepository {
        list(customerId: string): Promise<CartLine[]>;
        add(customerId: string, menuItemId: string, quantity: number, unitPricePence: number): Promise<void>; // upsert, quantity adds
        setQuantity(customerId: string, menuItemId: string, quantity: number): Promise<boolean>; // false when no such line
        remove(customerId: string, menuItemId: string): Promise<boolean>;
      }
      ```
      `createPgCartRepository(pool)` implements it; `createMemoryCartRepository()` is used by fast route tests.
    files:
      - apps/api/migrations/001_cart_items.up.sql
      - apps/api/migrations/001_cart_items.down.sql
      - apps/api/src/db/migrate.ts
      - apps/api/src/db/pool.ts
      - apps/api/src/cart/repository.ts
      - apps/api/src/cart/types.ts
    rationale: |
      ADR-0003: PostgreSQL written only by the Web API. Keyed by customer, not session, so the cart survives
      sign-out/sign-in (AC4) and is shared by concurrent sessions (AC5).
  - description: |
      Ports for the two things this story needs from other stories:
      ```ts
      export interface SessionResolver { customerIdFor(token: string | undefined): Promise<string | null>; }
      export interface MenuCatalogue {
        getMany(ids: string[]): Promise<Array<{ id: string; name: string; pricePence: number; available: boolean }>>;
      }
      ```
      `requireCustomer` preHandler reads `Authorization: Bearer <token>`, calls `SessionResolver`, sets `request.customerId`,
      else replies 401 `{ error: 'unauthenticated' }`. `buildApp(deps: Partial<AppDeps> = {})` keeps `buildApp()` working for
      the existing health test; cart routes register only when `deps` supplies them (`server.ts` wires the Postgres
      implementations from `DATABASE_URL`). `createPgMenuCatalogue(pool)` reads a `menu_items(id, name, price_pence, available)` table.
    files:
      - apps/api/src/app.ts
      - apps/api/src/server.ts
      - apps/api/src/auth/session.ts
      - apps/api/src/menu/catalogue.ts
    rationale: |
      Sign-in and menu display belong to other stories (item scope). Ports keep the cart testable and let those stories
      plug in without changing cart code. ADR-0002: all business logic in the Web API.
  - description: |
      Cart routes (all behind `requireCustomer`):
      - `GET /cart` -> `{ items: [{ menuItemId, name, quantity, unitPricePence, lineTotalPence }], totalPence }`
      - `POST /cart/items` body `{ menuItemId, quantity? = 1 }` -> 201 with the cart; 404 `menu_item_not_found`, 409 `menu_item_unavailable` when not available; stores the current price
      - `PATCH /cart/items/:menuItemId` body `{ quantity }` (1..99) -> 200 with the cart; 404 when the line is absent
      - `DELETE /cart/items/:menuItemId` -> 200 with the cart (idempotent)
      Fastify JSON schema validates bodies (400 on quantity outside 1..99 or non-integer).
    files:
      - apps/api/src/cart/routes.ts
      - apps/api/src/cart/service.ts
    rationale: Covers AC1-AC5 and AC8 (API side, 401).
  - description: |
      Checkout check: `POST /checkout/check` (behind `requireCustomer`) loads the cart, compares each line with
      `MenuCatalogue`, and replies 200 `{ ok: true }` or 409
      `{ error: 'cart_not_payable', issues: [{ menuItemId, name, reason: 'unavailable' | 'price_changed', newPricePence?, previousPricePence? }] }`.
      An empty cart replies 409 `{ error: 'cart_empty' }`. The route is strictly read-only: it never writes the cart, and no
      payment outcome handler exists that writes it, so failed, declined and abandoned payments leave the cart untouched (AC6).
      Stripe itself (creating the payment, redirect URLs) belongs to the checkout/payment story and is not called here (ADR-0004).
    files:
      - apps/api/src/checkout/routes.ts
      - apps/api/src/checkout/check.ts
    rationale: Covers AC10, AC11 and the API half of AC6.
  - description: |
      Web: typed API client and session plumbing. `apiFetch(path, init)` in `lib/api.ts` calls `process.env.API_BASE_URL`
      (default `http://localhost:8081`) and forwards the session token from the `session` cookie as a Bearer header;
      the Web App never touches the database (ADR-0001). `lib/return-to.ts` exports
      `signInRedirect(returnTo: string): string` -> `/sign-in?returnTo=<encoded>` and
      `safeReturnTo(value: string | null | undefined): string` which only accepts same-site relative paths starting with `/`
      (not `//`, no scheme), else `/`. `middleware.ts` redirects signed-out requests (no `session` cookie) for `/cart` and `/checkout`
      to `signInRedirect(path)`. Server actions `addToCart`, `setQuantity`, `removeItem` call the API and redirect to
      `signInRedirect(returnTo)` on a 401 (AC8); `AddToCartForm` passes the menu item path as `returnTo` (AC9).
    files:
      - apps/web/src/lib/api.ts
      - apps/web/src/lib/return-to.ts
      - apps/web/src/middleware.ts
      - apps/web/src/app/cart/actions.ts
    rationale: |
      AC8/AC9. The sign-in page itself is another story; it must call `safeReturnTo` on `returnTo` (listed as an open question).
  - description: |
      Web: design-system loading and shell. Import `apps/web/design/tokens.css` and `apps/web/design/prototype-utils.css`
      once in `apps/web/src/app/layout.tsx` (today `layout.tsx` imports no stylesheet and there is no global CSS or Tailwind).
      `app-shell.html` keeps its shell rules (`.app-shell`, `.app-nav`, `.app-main`, `.app-header`, `.app-content`) in an inline `<style>`
      block, not a stylesheet, so add `apps/web/src/app/shell.css` containing those same rules on the same tokens, and an `AppShell`
      component wrapping `children`. Copy `icons.svg` into `apps/web/public/icons.svg` so `<use href="/icons.svg#i-trash"/>` resolves.
    files:
      - apps/web/src/app/layout.tsx
      - apps/web/src/app/shell.css
      - apps/web/src/components/AppShell.tsx
      - apps/web/src/components/Icon.tsx
      - apps/web/public/icons.svg
    rationale: The pages below need tokens, `.page`/`.card`/`.table`/`.alert`/`.empty-state`/`.skeleton` and the shell.
  - description: |
      Web: cart UI. `/cart` uses the `table` page template (`.page`, `.page-header`, `.page-body`, `.table`, `.card`), inside the shell.
      Each row: item name, price, quantity form (`.input`, `.btn-secondary` "Update quantity"), a `.btn-icon` Remove button with
      the `trash` glyph and `aria-label="Remove {name}"`, line total. Footer shows total and a `.btn-primary` "Continue to payment" that calls
      `POST /checkout/check` through a server action and navigates to `/checkout`. `AddToCartForm({ menuItemId, returnTo })`
      has `.btn-primary` "Add to cart" with the `plus` glyph (`aria-hidden`, `--icon-size-md`). States: loading (`loading.tsx`
      with `.skeleton` rows), empty (`.empty-state`, "Your cart is empty" with a link to the menu), error (`.alert .alert-danger`
      "We could not load your cart. Try again."). Money is formatted by `formatPence(n)` -> `£12.50`. Tokens used: `--space-2`, `--space-3`,
      `--density-gap`, `--density-padding`, `--section-gap`, `--font-size-md`, `--font-size-3xl`, `--color-fg`, `--color-fg-muted`,
      `--color-border`, `--color-danger-text`, `--control-height-md`, `--icon-size-md`; no literal colour or pixel value.
    files:
      - apps/web/src/app/cart/page.tsx
      - apps/web/src/app/cart/loading.tsx
      - apps/web/src/components/CartTable.tsx
      - apps/web/src/components/AddToCartForm.tsx
      - apps/web/src/lib/money.ts
    rationale: AC1-AC5 on screen. Mounting `AddToCartForm` on the menu item page is Menu Browsing's file.
  - description: |
      Web: `/checkout` page using the `check-answers` template: shows the cart (read-only) and "Continue to payment". It reads
      `searchParams.payment` in `failed | declined | abandoned` and renders one `.alert .alert-danger` with the copy
      "Your payment did not go through. Your cart is unchanged. Check your card details and try again." (same message for the three,
      AC7). When the check endpoint returned 409, it renders each issue in a `.badge .badge-danger`
      ("Unavailable" or "Price changed") with the new price, and disables the pay button (AC10, AC11). Stripe session
      creation and the redirect back with `?payment=` are the checkout/payment story's work.
    files:
      - apps/web/src/app/checkout/page.tsx
      - apps/web/src/app/checkout/loading.tsx
      - apps/web/src/components/PaymentError.tsx
      - apps/web/src/components/CheckoutIssues.tsx
    rationale: AC6, AC7, AC10, AC11 on screen.
  - description: |
      Test infrastructure: add `pg`, `@types/pg`, `testcontainers` and `@testcontainers/postgresql` to the API (integration tests per
      confirmed stack). Add a `migrate` npm script. Document `DATABASE_URL` and `API_BASE_URL` in the README.
    files:
      - apps/api/package.json
      - README.md
    rationale: ADR-0008 requires integration tests; the cart repository must be proved against real PostgreSQL.

tests:
  - |
    AC1 (api route, memory repo, fake session/catalogue) in `apps/api/test/cart.routes.test.ts`, written first:
    ```ts
    const res = await app.inject({ method: 'POST', url: '/cart/items', headers: auth('tok-a'), payload: { menuItemId: 'm1' } });
    expect(res.statusCode).toBe(201);
    expect(res.json().items).toEqual([expect.objectContaining({ menuItemId: 'm1', quantity: 1 })]);
    ```
    Web: `apps/web/tests/unit/add-to-cart-form.test.tsx` asserts `renderToString(<AddToCartForm menuItemId="m1" returnTo="/menu/m1" />)` contains `Add to cart`.
  - |
    AC2: after adding m1, `PATCH /cart/items/m1` with `{ quantity: 3 }` then `GET /cart`:
    `expect(cart.items[0].quantity).toBe(3)`. Also `expect(patch400.statusCode).toBe(400)` for `quantity: 0` and `100`, and 404 for an absent line.
    Web: `cart-table.test.tsx` renders `<CartTable items=[{menuItemId:'m1',name:'Soup',quantity:3,...}] />` and expects `value="3"`.
  - |
    AC3: `DELETE /cart/items/m1` then `GET /cart` -> `expect(cart.items).toEqual([])`; second DELETE still 200. Web test: rendered Remove button has `aria-label="Remove Soup"`.
  - |
    AC4 (integration, `apps/api/test/cart.repository.int.test.ts`, Testcontainers PostgreSQL, applies `migrations/*.up.sql`):
    add two lines with one `createPgCartRepository(pool)`, build a second repository on a NEW pool (simulates sign-out/sign-in and restart), and
    `expect(await repo2.list('c1')).toEqual(await repo1.list('c1'))` with the same items and quantities. Includes a check that `add` of the same
    item twice sums quantities, and that the down migration drops the table.
  - |
    AC5: route test with `SessionResolver` mapping `tok-a1` and `tok-a2` to customer `c1`: add with `tok-a1`, then
    `GET /cart` with `tok-a2` -> same items and quantities; `tok-b` (customer `c2`) sees `items: []`.
  - |
    AC6 (api): `POST /checkout/check` is read-only. Snapshot `GET /cart`, call `/checkout/check` (both 200 and 409 paths), snapshot again:
    `expect(after).toEqual(before)`. Web: `checkout-page.test.tsx` renders the page with `payment=failed|declined|abandoned` and the same cart,
    and expects the cart row (`Soup`, quantity) still present for each of the three.
  - |
    AC7 (web, `it.each(['failed','declined','abandoned'])`): `renderToString(await CheckoutPage({ searchParams: { payment } }))` contains
    `Your payment did not go through` and `alert-danger`; with no `payment` param it does not.
  - |
    AC8: api `POST /cart/items`, `PATCH /cart/items/m1` and `GET /cart` without a token -> `expect(res.statusCode).toBe(401)`.
    Web (`middleware.test.ts`): request to `/cart` with no `session` cookie ->
    `expect(res.headers.get('location')).toContain('/sign-in?returnTo=%2Fcart')`; action test: a 401 from the API redirects to `signInRedirect(returnTo)`.
  - |
    AC9 (`return-to.test.ts`): `expect(signInRedirect('/menu/m1')).toBe('/sign-in?returnTo=%2Fmenu%2Fm1')`;
    `expect(safeReturnTo('/menu/m1')).toBe('/menu/m1')`; `expect(safeReturnTo('//evil.example')).toBe('/')`; `expect(safeReturnTo('https://evil.example')).toBe('/')`; `expect(safeReturnTo(null)).toBe('/')`.
  - |
    AC10 (`apps/api/test/checkout.check.test.ts`): cart holds m1; catalogue marks m1 `available: false` -> `expect(res.statusCode).toBe(409)` and
    `expect(res.json().error).toBe('cart_not_payable')`; second case where catalogue price differs from the stored `unit_price_pence` -> also 409; unchanged cart -> 200 `{ ok: true }`; empty cart -> 409 `cart_empty`.
  - |
    AC11: `expect(res.json().issues).toEqual([{ menuItemId: 'm1', name: 'Soup', reason: 'unavailable' }])` and, for the price case,
    `[{ menuItemId: 'm1', name: 'Soup', reason: 'price_changed', previousPricePence: 500, newPricePence: 650 }]`. Web: `CheckoutIssues` render contains `Unavailable`, `Price changed` and `£6.50`, and the pay button has `disabled`.
  - |
    End-to-end (Playwright, `apps/web/tests/e2e/cart.spec.ts`, API on a Testcontainers/CI database with a stub session and a seeded menu item): signed-out visit to the
    add-to-cart control lands on `/sign-in?returnTo=%2Fmenu%2Fm1`; signed in, add, change quantity, remove, sign out and in again keeps the cart. Run per ADR-0008.

assumptions_or_open_questions:
  - |
    Sign-in (accounts, sessions, the `/sign-in` page and the `session` cookie) does not exist in the repo (I read `apps/api/src/app.ts`, which has only `/health`,
    and `apps/web/src/app`, which has only the home page). The plan assumes another story delivers it and that the sign-in page applies `safeReturnTo`. Until then AC9 is only
    provable up to the redirect URL.
  - |
    The menu (`menu_items` table, menu item page `/menu/[id]`) does not exist yet and belongs to Menu Browsing. The plan reads it through the `MenuCatalogue` port and
    assumes columns `id, name, price_pence, available`. `AddToCartForm` is built here but mounted on the menu item page by that story.
  - |
    The checkout and payment story owns Stripe session creation and the redirect back with `?payment=failed|declined|abandoned`. This plan only defines that
    return contract and the error display; the query parameter name is my choice and must be matched by that story.
  - |
    Currency and money format: assumed GBP stored as integer pence (UK-region deployment, ADR-0006). Not stated in the item.
  - |
    The design system's sidebar navigation and brand wording in `UI-GUIDELINES.md` describe a team task tool (Overview, Boards, My tasks, Settings, "four items only").
    That does not fit a food-ordering product, so no Cart nav item is added; the cart is reached from a header link. Product name and navigation need a design-system decision.
  - |
    The `check-answers` and `table` page templates are named in the layout kit but I did not open `layout-templates.html` in full; the implementer should copy their structure from that file.
  - |
    Open project-wide questions (retention and backup of order and payment records, expected order volume and peak load) do not affect this story: cart rows are
    small and unbounded growth is limited to one row per customer and item. No retention or clean-up job is planned for carts.
  - |
    Price-change recovery: a customer whose line is flagged `price_changed` is blocked until they remove and re-add the item (re-adding stores the new price). A "accept new price" action is not in the acceptance criteria and is not planned.

decisions:
  - decision: Store the cart per customer in PostgreSQL in a single `cart_items` table keyed by customer and menu item.
    rationale: Keying by customer, not session, gives persistence across sign-out/in (AC4) and sharing across sessions (AC5) with no sync logic.
    alternatives:
      - One carts table plus a lines table
      - Cart held in the session or browser storage
    durable: true
    evidence:
      - apps/api/migrations/001_cart_items.up.sql
    scope: api
    status: follows
    follows_adr:
      - ADR-0003
  - decision: Expose the cart and checkout check only as REST endpoints in the Web API and call them from the Web App through server actions.
    rationale: Business logic and data access stay in the API; the web app never touches the database.
    alternatives:
      - Next.js route handlers querying PostgreSQL directly
    durable: false
    evidence: []
    scope: project-wide
    status: follows
    follows_adr:
      - ADR-0001
      - ADR-0002
  - decision: Keep payment outcomes from ever writing the cart; the checkout check is read-only.
    rationale: Project decision for TESTING-PROD-EPIC-004 says failed, declined and abandoned payments leave no order and the cart intact.
    alternatives:
      - Snapshot the cart before payment and restore it on failure
    durable: true
    evidence:
      - apps/api/src/checkout/check.ts
    scope: api
    status: proposed
  - decision: Store the price the customer saw in `unit_price_pence` and compare it with the catalogue price at checkout.
    rationale: It is the only way to detect "price has changed" (AC10, AC11) without a price history table.
    alternatives:
      - Always show the current catalogue price and never detect change
    durable: true
    evidence:
      - apps/api/migrations/001_cart_items.up.sql
    scope: api
    status: proposed
  - decision: Adding an item already in the cart increases its quantity; quantity is limited to 1..99 and removal uses DELETE.
    rationale: Avoids duplicate lines and keeps the quantity rule in one place.
    alternatives:
      - Reject a duplicate add with 409
      - Allow quantity 0 to mean remove
    durable: false
    evidence: []
    scope: api
    status: proposed
  - decision: Put sessions and the menu behind `SessionResolver` and `MenuCatalogue` ports injected into `buildApp`.
    rationale: Those capabilities belong to other stories and are not in the repo; ports keep this story testable and mergeable.
    alternatives:
      - Build a minimal sign-in and menu table in this story
    durable: true
    evidence:
      - apps/api/src/app.ts
    scope: api
    status: proposed
  - decision: Accept only same-site relative paths as `returnTo` after sign-in.
    rationale: Prevents an open redirect while meeting AC9.
    alternatives:
      - Accept any URL
    durable: true
    evidence:
      - apps/web/src/lib/return-to.ts
    scope: web
    status: proposed

open_questions:
  - question: Is sign-in (accounts, sessions, `/sign-in` page) delivered by a separate story that lands before this one?
    options:
      - Yes, separate story first
      - No, build a minimal sign-in here
    recommendation: Yes, separate story first
    rationale: The item's scope says only cart contents; building sign-in here would double the size and collide with that story. If no, this item should be split.
    durable: true
  - question: Does Menu Browsing deliver the `menu_items` table and the menu item page before this story, with the columns id, name, price_pence, available?
    options:
      - Yes, with those columns
      - No, build a minimal menu table here
    recommendation: Yes, with those columns
    rationale: The item's scope excludes menu display; the cart only needs read access through the `MenuCatalogue` port, so a different column name only changes one adapter.
    durable: true

estimated_points: 8

package_dependencies:
  - name: pg
    version: ^8.13.0
    ecosystem: npm
    rationale: PostgreSQL client for the cart repository and the menu catalogue adapter.
    component_id: comp_web_api
  - name: "@types/pg"
    version: ^8.11.0
    ecosystem: npm
    rationale: Types for pg under strict TypeScript.
    component_id: comp_web_api
  - name: testcontainers
    version: ^10.16.0
    ecosystem: npm
    rationale: Integration tests run against a real PostgreSQL (confirmed stack for the Web API).
    component_id: comp_web_api
  - name: "@testcontainers/postgresql"
    version: ^10.16.0
    ecosystem: npm
    rationale: Ready-made PostgreSQL container for the repository integration test.
    component_id: comp_web_api

notes: |
  ### Data & rollout
  - **Existing data**: new table only (`cart_items`); no existing rows or tables change.
  - **Backfill / seed**: none. The migration is idempotent (`create table if not exists`); `migrate.ts` records applied files in a `schema_migrations` table so it is safe to re-run.
  - **Settings**: `DATABASE_URL` (no default; the API starts without cart routes when unset, so `/health` still works) and `API_BASE_URL` for the web app (default `http://localhost:8081`, the port in `.arc/config/setup.yaml`). Both documented in `README.md`.
  - **Provisioning**: PostgreSQL on Amazon RDS (eu-west-2, ADR-0006) must exist with a `menu_items` table from Menu Browsing and a session mechanism from the sign-in story.
  - **Order and rollback**: run `npm run migrate` in `apps/api` before deploying the new API; roll back with `001_cart_items.down.sql` (drops only the cart table) or leave in place, since old code ignores it.

  Existing code read: `apps/api/src/app.ts` (`buildApp()` with `/health`), `apps/api/test/health.test.ts` (inject style), both `vitest.config.ts` files (web tests are `tests/unit/**/*.test.{ts,tsx}` in a node environment, rendered with `renderToString`), `apps/web/src/app/layout.tsx` (no stylesheet import today), `apps/web/design/*`.

  ```mermaid
  flowchart TD
    app["apps/api/src/app.ts buildApp"]:::touched
    server["apps/api/src/server.ts"]:::touched
    cartroutes["cart/routes.ts"]:::touched
    checkout["checkout/routes.ts"]:::touched
    repo["cart/repository.ts"]:::touched
    pg[("PostgreSQL cart_items")]
    session["auth/session.ts port"]:::touched
    cat["menu/catalogue.ts port"]:::touched
    layout["web layout.tsx"]:::touched
    cartpage["web cart/page.tsx"]:::touched
    checkoutpage["web checkout/page.tsx"]:::touched
    actions["web cart/actions.ts"]:::touched
    mw["web middleware.ts"]:::touched
    server --> app
    app --> cartroutes
    app --> checkout
    cartroutes --> repo --> pg
    cartroutes --> session
    cartroutes --> cat
    checkout --> repo
    checkout --> cat
    layout --> cartpage
    layout --> checkoutpage
    cartpage --> actions
    checkoutpage --> actions
    actions -->|REST via API_BASE_URL| app
    mw -->|signed-out redirect| cartpage
    classDef touched fill:#f96,color:#000
  ```

review_focus: |
  IN: cart storage and REST in the API, checkout check, web cart and checkout pages, signed-out redirect with safe return. OUT: sign-in, menu display, Stripe session creation and
  the payment redirect (only the `?payment=` error display and the never-mutate-the-cart rule are here). Riskiest parts: the `buildApp(deps)` change must keep `buildApp()` and the existing health test working,
  and the `returnTo` handling must stay an open-redirect-safe relative path. The ports for sessions and the menu are deliberate, not unfinished work.
