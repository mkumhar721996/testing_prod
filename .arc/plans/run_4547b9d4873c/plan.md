summary: |
  Build the Stock market dashboard and SIP detail screens from design-v9 (2).html as a real feature. The Web API (Fastify) gets REST endpoints for market overview (index tiles, top gainers/losers, news, upcoming IPOs), the watchlist (list, symbol search, add), per-stock price history by range, and the SIP plan (read, pause/resume, edit amount with a $25 minimum). Market figures come from an external market data feed behind a provider interface; the Web App (Next.js) renders the screens from those endpoints only (ADR-0001/0002) with loading, empty and error states, filters, sorting, range chips, the Add stock behaviour, the pause/resume toggle and the edit-amount dialog, styled only with the design tokens and the design system's stylesheet. Tests are written first at each layer (API Vitest, web Vitest + Testing Library, one Playwright journey).
scope:
  - description: |
      API market data feed boundary. Define `MarketDataProvider` (indices, quotes by symbols, symbol search, history by range, gainers, losers, news, IPOs) and an HTTP implementation configured by `MARKET_DATA_BASE_URL` (+ optional `MARKET_DATA_API_KEY`). An unreachable or failing feed throws `FeedUnavailableError`, which the routes map to HTTP 502 with `{ error: "market_data_unavailable" }`.
      ```ts
      export interface MarketDataProvider {
        indices(): Promise<IndexQuote[]>;
        quotes(symbols: string[]): Promise<Quote[]>;
        searchSymbols(q: string): Promise<SymbolMatch[]>;
        history(symbol: string, range: "1D" | "1W" | "1M" | "1Y"): Promise<number[]>;
        movers(): Promise<{ gainers: Quote[]; losers: Quote[] }>;
        news(): Promise<NewsItem[]>;
        ipos(): Promise<Ipo[]>;
      }
      ```
    files:
      - apps/api/src/market/provider.ts
      - apps/api/src/market/httpProvider.ts
      - apps/api/src/market/types.ts
      - apps/api/test/market/httpProvider.test.ts
    rationale: |
      ACs 29-31 and 37 require values from the feed, not sample content; a provider interface keeps routes testable with a fake and keeps the feed behind the Web API.
  - description: |
      API routes under `/api`: `GET /api/market/overview` (indices, gainers, losers, news, ipos, asOf), `GET /api/watchlist` (rows with the feed price, change %, volume), `GET /api/symbols?q=`, `POST /api/watchlist` body `{ symbol }`, `GET /api/stocks/:symbol/history?range=1D|1W|1M|1Y`. `buildApp` gains an options argument so tests inject a fake provider and repositories: `buildApp(deps?: { market?: MarketDataProvider; watchlist?: WatchlistRepository; sip?: SipRepository })`. Default watchlist is seeded with the ten symbols of the design (AAPL, MSFT, NVDA, TSLA, AMZN, GOOGL, META, JPM, V, NFLX).
    files:
      - apps/api/src/app.ts
      - apps/api/src/routes/market.ts
      - apps/api/src/routes/watchlist.ts
      - apps/api/src/watchlist/repository.ts
      - apps/api/test/market.routes.test.ts
      - apps/api/test/watchlist.routes.test.ts
    rationale: |
      Business logic and data access live in the API (ADR-0002). Covers ACs 2, 27, 29-31, 34-37 on the server side. apps/api/src/server.ts is unchanged: it calls `buildApp()` with no argument, and the new `deps` parameter is optional, defaulting to the HTTP provider built from environment variables and the seeded in-memory repositories; the existing /health route and its test behave as before.
  - description: |
      API SIP routes: `GET /api/sip` returns `{ status: "Active" | "Paused", monthlyAmount, nextDebit: "Jan 5", totalInvested, currentValue, invested: number[], value: number[], instalments: [...] }`; `POST /api/sip/pause` and `POST /api/sip/resume` toggle status; `PATCH /api/sip` body `{ monthlyAmount }` rejects values below 25 with 400 `{ error: "amount_too_small", message: "Enter an amount of at least $25." }` and leaves the stored amount unchanged. No step rule is enforced (AC 28 saves $30). The plan starts as Active at $500 with the design's totals and instalment history.
    files:
      - apps/api/src/routes/sip.ts
      - apps/api/src/sip/repository.ts
      - apps/api/test/sip.routes.test.ts
    rationale: |
      ACs 13-25, 28 need the amount and status to be real, validated server-side, not a client-only toggle.
  - description: |
      Web: load the design system once. Import `../../design/tokens.css` and `../../design/prototype-utils.css` in `apps/web/src/app/layout.tsx` (nothing loads them today: layout.tsx imports no stylesheet). Add `apps/web/src/app/dashboard.css` for the prototype's own classes (`.dash-body`, `.gain`, `.loss`, `.chart-box`, `.symbol`, `.sort-pair`, `.search-field`, `.panel-list`, `.news-list`, `.modal-panel`, `.tile-skeleton`, `.row-skeleton`, toast) written only with tokens (`--space-*`, `--density-gap`, `--density-row-height`, `--color-success-text`, `--color-danger-text`, `--font-family-mono`, `--z-modal`, `--z-toast`, `--container-sm`, `--control-height-sm`). Add `apps/web/next.config.ts` rewrites so `/api/:path*` proxies to `API_BASE_URL` (default `http://127.0.0.1:3000`), keeping browser calls same-origin. Wrap pages in the app shell (nav, header, footer from app-shell.html, icons from icons.svg: home, search, bell, plus, sliders, kanban, check).
    files:
      - apps/web/src/app/layout.tsx
      - apps/web/src/app/dashboard.css
      - apps/web/next.config.ts
      - apps/web/src/components/AppShell.tsx
      - apps/web/src/components/Icon.tsx
      - apps/web/public/icons.svg
    rationale: |
      Tokens are not loaded yet; every UI step depends on them. The prototype classes defined only in its inline style are redefined on tokens; classes defined in prototype-utils.css (`.card`, `.stat`, `.chip`, `.table`, `.alert`, `.skeleton`, `.empty-state`, `.breadcrumb`, `.toolbar`, `.page`, `.backdrop`, `.btn`, `.badge`, `.field`) are used as they are.
  - description: |
      Web pure logic and API client: `filterRows(rows, "all"|"increase"|"decrease")` (increase = change >= 0, decrease = change < 0), `sortRows(rows, "price", "up"|"down")`, `validateAmount(n)` (>= 25), `formatDelta`, and a typed `api.ts` client (`getOverview`, `getWatchlist`, `searchSymbols`, `addToWatchlist`, `getHistory`, `getSip`, `pauseSip`, `resumeSip`, `updateSipAmount`) that throws `ApiError` on non-2xx.
    files:
      - apps/web/src/lib/watchlist.ts
      - apps/web/src/lib/sip.ts
      - apps/web/src/lib/api.ts
      - apps/web/tests/unit/watchlist.test.ts
      - apps/web/tests/unit/sip.test.ts
    rationale: |
      ACs 3-7 and 22-25 are rules best proven as pure functions before the components.
  - description: |
      Web dashboard page (page template `dashboard`, route `/`, replacing the hello page; `greeting.ts` and its test stay as they are unless the home test is replaced). Client component `Dashboard` with states `loading` (`.skeleton` tiles and rows, `role=status`, `aria-busy`), `error` (`.alert .alert-danger` "Market data could not be loaded" plus Try again, which returns to loading and re-fetches; a second failure shows error again), `empty` (`.empty-state` "Your watchlist is empty" with Add a stock button) and default. Default shows: three index tiles (S&P 500, NASDAQ Composite, Dow Jones) with feed values; watchlist table with All / Increase / Decrease chips (`aria-pressed`), Sort price up/down buttons (`aria-label`), row selection that sets the price panel title to `SYMBOL · Name`; price panel starting on AAPL with the 1D chip pressed and 1W/1M/1Y chips (only one pressed) drawing history as an inline SVG polyline coloured with `--color-viz-1`; Market news, Top gainers, Top losers, Upcoming IPOs panels from the overview endpoint; Your SIP plans card with View SIP detail. Add stock button shows a status message 'Type a symbol in the search box to add it to your watchlist' and focuses the Search symbol input; picking a result from the symbol search calls `POST /api/watchlist` and appends the row.
    files:
      - apps/web/src/app/page.tsx
      - apps/web/src/components/Dashboard.tsx
      - apps/web/src/components/Watchlist.tsx
      - apps/web/src/components/PricePanel.tsx
      - apps/web/src/components/SymbolSearch.tsx
      - apps/web/src/components/Toast.tsx
      - apps/web/tests/unit/dashboard.test.tsx
      - apps/web/tests/unit/page.test.tsx
    rationale: |
      ACs 1-11, 26-27, 29-37. The existing home test asserting "Hello, world!" is replaced because the home page becomes the dashboard.
  - description: |
      Web SIP detail screen (template `dashboard`, route `/sip`, linked from View SIP detail; the Overview breadcrumb link goes to `/`). Shows the Active/Paused badge (`badge-success` / `badge-warning`), Pause SIP / Resume SIP button, Monthly amount stat, next debit, totals, value chart, past instalments, and the Edit monthly amount dialog (`role=dialog`, `.backdrop`, focus moved into the dialog, Cancel and Escape close without saving, Save changes validates then calls PATCH and closes, an inline `.field-error` 'Enter an amount of at least $25.' keeps the dialog open and the amount unchanged). Toasts: 'SIP paused. No debit on Jan 5', 'SIP resumed. Next debit Jan 5'. State is taken from the API response, not toggled locally.
    files:
      - apps/web/src/app/sip/page.tsx
      - apps/web/src/components/SipDetail.tsx
      - apps/web/src/components/EditAmountDialog.tsx
      - apps/web/tests/unit/sip-detail.test.tsx
    rationale: |
      ACs 12-26 and 28.
  - description: |
      Test tooling for component tests (jsdom + Testing Library) and one end-to-end journey in Playwright against stubbed API routes (`page.route`) covering dashboard to SIP detail, pause, edit amount, back to Overview. Component test files declare `// @vitest-environment jsdom`, so the existing node default and `tests/unit/**` include in vitest.config.ts stay unchanged.
    files:
      - apps/web/package.json
      - apps/web/tests/e2e/dashboard.spec.ts
      - apps/api/.env.example
    rationale: |
      ADR-0008 requires unit and end-to-end tests. `.env.example` documents MARKET_DATA_BASE_URL, MARKET_DATA_API_KEY and web API_BASE_URL.
tests:
  - |
    AC1 (web, dashboard.test.tsx): first render with a stubbed API.
    ```ts
    expect(await screen.findByRole("heading", { name: "AAPL · Apple Inc." })).toBeTruthy();
    expect(screen.getByRole("button", { name: "1D" }).getAttribute("aria-pressed")).toBe("true");
    ```
  - |
    AC2 and AC29 (api market.routes.test.ts, web dashboard.test.tsx): with a fake provider returning S&P 500 5482.10, NASDAQ Composite 17905.37, Dow Jones 38912.44, `GET /api/market/overview` returns them (`expect(res.json().indices.map((i) => i.name)).toEqual(["S&P 500","NASDAQ Composite","Dow Jones"])`) and the web tiles show `5,482.10`, `17,905.37`, `38,912.44`.
  - |
    AC3 (watchlist.test.ts and dashboard.test.tsx): `expect(filterRows(rows, "increase").every((r) => r.change >= 0)).toBe(true)`; with a row at change 0 present it is kept; clicking Increase hides TSLA, NVDA, JPM, NFLX.
  - |
    AC4: `expect(filterRows(rows, "decrease").map((r) => r.symbol)).toEqual(["NVDA","TSLA","JPM","NFLX"])`; component test clicks Increase then Decrease and sees only those rows.
  - |
    AC5: after Decrease then All, `expect(screen.getAllByTestId("watch-row")).toHaveLength(10)`.
  - |
    AC6: `expect(sortRows(rows, "price", "up").map((r) => r.price)).toEqual([...prices].sort((a, b) => a - b))`; clicking button name "Sort price up" renders rows lowest first.
  - |
    AC7: same with "down" and descending order via the "Sort price down" button.
  - |
    AC8: click the TSLA row, then `expect(screen.getByRole("heading", { name: "TSLA · Tesla Inc." })).toBeTruthy()`.
  - |
    AC9: click "1W"; `expect(pressedRanges()).toEqual(["1W"])` where the helper lists chips in the Chart range group with aria-pressed true; history is requested with `range=1W`.
  - |
    AC10 and AC11: click "Add stock"; `expect(await screen.findByText("Type a symbol in the search box to add it to your watchlist")).toBeTruthy()` and `expect(document.activeElement).toBe(screen.getByLabelText("Search symbol"))`.
  - |
    AC12: click "View SIP detail"; the SIP detail heading is shown (e2e dashboard.spec.ts: `await expect(page).toHaveURL(/\/sip$/)`).
  - |
    AC13, AC14, AC15 (sip.routes.test.ts and sip-detail.test.tsx): `POST /api/sip/pause` returns `status: "Paused"`; in the component after clicking Pause SIP, `expect(screen.getByText("Paused")).toBeTruthy()`, `expect(screen.getByRole("button", { name: "Resume SIP" })).toBeTruthy()`, and the toast `SIP paused. No debit on Jan 5` is shown.
  - |
    AC16: starting paused, click Resume SIP; `expect(screen.getByText("Active")).toBeTruthy()`; API `POST /api/sip/resume` returns Active.
  - |
    AC17: click "Edit amount"; `expect(screen.getByRole("dialog", { name: "Edit monthly amount" })).toBeTruthy()`.
  - |
    AC18 and AC19: open dialog, type 750 into Monthly amount, click Cancel; `expect(screen.queryByRole("dialog")).toBeNull()` and `expect(screen.getByText("$500")).toBeTruthy()`; no PATCH call made.
  - |
    AC20 and AC21: amount 750, Save changes; PATCH `{ monthlyAmount: 750 }` called, `expect(await screen.findByText("$750")).toBeTruthy()`, dialog gone.
  - |
    AC22 and AC28: amounts 25 and 30 save and show `$25` and `$30`; API test `PATCH /api/sip` with 30 returns 200 (boundary and no step rule).
  - |
    AC23, AC24, AC25: amount 24, Save changes; `expect(screen.getByRole("alert").textContent).toBe("Enter an amount of at least $25.")`, dialog still present, `$500` still shown; API `PATCH` with 24 returns 400 and a following GET still shows 500; `validateAmount(24)` is false and `validateAmount(25)` is true.
  - |
    AC26: on SIP detail click the Overview breadcrumb link; `expect(link.getAttribute("href")).toBe("/")`; e2e confirms the dashboard heading shows.
  - |
    AC27 (watchlist.routes.test.ts and component): `POST /api/watchlist {symbol:"CRM"}` returns 201 and a later GET includes CRM with the feed price; unknown symbol returns 404; duplicate returns 200 without a second row; in the component, typing "CR" and choosing the CRM result adds a row.
  - |
    AC30: fake provider quote AAPL 250.00; `GET /api/watchlist` row `price` is 250 and the web row shows `250.00`, not 212.45.
  - |
    AC31: fake provider returns distinct gainers, losers, news and ipos; overview returns them; the web panels render those names and none of the prototype strings such as "Northwind Energy" appear.
  - |
    AC32: stub fetch to reject, find the error state, click "Try again"; `expect(screen.getByRole("status", { name: "Loading market data" })).toBeTruthy()` immediately after the click.
  - |
    AC33: fetch still rejects after Try again; `expect(await screen.findByRole("alert")).toBeTruthy()` and the loading state is gone.
  - |
    AC34 and AC35: `GET /api/watchlist` empty returns `[]`; component with `[]` shows "Your watchlist is empty" and a button "Add a stock"; with one row the empty text is absent.
  - |
    AC36: fetch left pending; `expect(screen.getByRole("status", { name: "Loading market data" })).toBeTruthy()`.
  - |
    AC37 (api and web): provider throws `FeedUnavailableError`; `expect(res.statusCode).toBe(502)`; the web shows `Market data could not be loaded`.
  - |
    httpProvider.test.ts: a refused connection or non-2xx throws `FeedUnavailableError`; a valid payload is mapped to `IndexQuote[]` with numeric values.
assumptions_or_open_questions:
  - |
    The vendor and wire format of the market data feed are not named anywhere in the story, the repository or the architecture docs (apps/api has only a /health route). The plan defines a provider interface and an HTTP implementation configured by environment variables; the real mapping inside httpProvider.ts needs the chosen vendor's response shape.
  - |
    The prototype's watchlist is the ten sample stocks. The plan seeds a default watchlist of those ten symbols so that the first-open acceptance criteria hold; there is no per-user concept yet because the repository has no authentication.
  - |
    The prototype shows "Last updated 4:00 PM ET" and a "Next debit Jan 5" as fixed text. The plan takes the last-updated time from the feed's asOf value and keeps the SIP next debit and instalment history as seed data in the SIP repository (no scheduling or debit logic).
  - |
    Chart: the prototype uses Chart.js from a CDN. The plan draws a small inline SVG line instead, avoiding a new dependency; if Chart.js is wanted that is a one-line package change.
  - |
    The prototype's sort toast ('Sorted by price, lowest first') and Change sort buttons are not in the acceptance criteria. The plan builds Change sort buttons with the same pure function for parity but adds no AC tests beyond the price sort; drop them if the reviewer wants strictly the ACs.
  - |
    AC12 and AC26 name an Overview breadcrumb. The prototype's shell nav items (Boards, My tasks, Settings) lead nowhere and are rendered as inert links.
decisions:
  - decision: Serve the dashboard data through Web API REST endpoints under /api and have the Web App proxy them with a Next.js rewrite
    rationale: The Web App may only reach data through the Web API, and a same-origin rewrite avoids CORS configuration and an extra dependency.
    alternatives:
      - Enable CORS on the API with @fastify/cors and call it cross-origin from the browser
      - Call the feed directly from Next.js server components
    durable: true
    evidence:
      - apps/web/next.config.ts
      - apps/api/src/app.ts
    scope: project-wide
    status: follows
    follows_adr:
      - ADR-0001
      - ADR-0002
  - decision: Put the market feed behind a MarketDataProvider interface and map feed failure to HTTP 502 with error market_data_unavailable
    rationale: Lets routes be tested with a fake and gives the web a single error signal for the error state.
    alternatives:
      - Return 200 with partial data and an error flag
      - Let the provider's raw error reach the client as 500
    durable: true
    evidence:
      - apps/api/src/market/provider.ts
    scope: api
    status: proposed
  - decision: Enforce the $25 minimum on the server (400 amount_too_small) as well as in the dialog, with no step rule
    rationale: AC 28 saves $30 although the prototype input has step 25; the server is the authority on the rule.
    alternatives:
      - Validate only in the browser
      - Enforce multiples of 25
    durable: false
    evidence: []
    scope: api
    status: proposed
  - decision: Draw the price and SIP charts as inline SVG coloured with design tokens
    rationale: No chart dependency is needed for a single line series and tokens colour it.
    alternatives:
      - Chart.js as in the prototype
    durable: false
    evidence: []
    scope: web
    status: proposed
open_questions:
  - question: Where should the watchlist and the SIP plan be stored for this story, given there is no database in the repository yet?
    options:
      - In-memory repositories behind interfaces now, PostgreSQL in a follow-up story
      - Add PostgreSQL schema, migrations and Testcontainers tests in this story
    recommendation: In-memory repositories behind interfaces now, PostgreSQL in a follow-up story
    rationale: ADR-0003 says application data lives in PostgreSQL, but no database wiring, migrations or connection settings exist yet and adding them roughly doubles the work. The repository interfaces make the later swap local. This is a stated departure until that story lands.
    durable: true
    deviates_adr:
      - ADR-0003
  - question: Which market data vendor and API should the HTTP provider call?
    options: []
    recommendation: Use a vendor-neutral JSON contract configured by MARKET_DATA_BASE_URL and adapt it once the vendor is chosen
    rationale: The story only says "the market data feed"; guessing a vendor risks rework of httpProvider.ts and its tests.
    durable: true
estimated_points: 8
package_dependencies:
  - name: jsdom
    version: ^25.0.1
    ecosystem: npm
    component_id: comp_web_app
    rationale: DOM environment for Vitest component tests of the dashboard and SIP screens.
  - name: "@testing-library/react"
    version: ^16.1.0
    ecosystem: npm
    component_id: comp_web_app
    rationale: Render and query React 19 components in unit tests.
  - name: "@testing-library/dom"
    version: ^10.4.0
    ecosystem: npm
    component_id: comp_web_app
    rationale: Peer dependency of @testing-library/react.
  - name: "@testing-library/user-event"
    version: ^14.5.2
    ecosystem: npm
    component_id: comp_web_app
    rationale: Realistic click and typing interactions for filter, sort, dialog and form tests.
notes: |
  ### Data & rollout

  - **Existing data**: None — no database or stored data exists in the repository today; the watchlist and SIP repositories are new in-memory stores (see open question on PostgreSQL).
  - **Backfill / seed**: The default watchlist of ten symbols and the SIP plan (Active, $500, history from the design) are seeded in code at startup; seeding is idempotent because it runs on each process start against an empty store.
  - **Settings**: `MARKET_DATA_BASE_URL` (api; when unset the market routes return 502 so the dashboard shows the error state), `MARKET_DATA_API_KEY` (api, optional), `API_BASE_URL` (web, default `http://127.0.0.1:3000`), all documented in `apps/api/.env.example`.
  - **Provisioning**: Access to the chosen market data feed (URL and key) must exist in each environment before the dashboard shows data.
  - **Order and rollback**: Deploy the API first, then the web app; rollback is redeploying the previous web image, since nothing is migrated.

  Design system: `tokens.css` and `prototype-utils.css` in `apps/web/design/` are not imported anywhere yet (`apps/web/src/app/layout.tsx` has no stylesheet import), so the layout step adds both imports. Icons used from icons.svg: home, search, bell, plus (others in the prototype, such as chevrons or menu, are not in the project's icon set and are not used; the Menu button is omitted or text-labelled). The ▲/▼ sort glyphs in the prototype are text characters on buttons with aria-labels. Colour comes from tokens only, including `--color-success-text`, `--color-danger-text`, `--color-viz-1`, `--color-primary-soft`.

  ```mermaid
  flowchart TD
    layout[web layout.tsx] --> shell[AppShell]
    page[web page.tsx] --> dash[Dashboard]
    dash --> client[web lib/api.ts]
    sip[web sip/page.tsx] --> client
    client -->|/api rewrite| app[api app.ts]
    app --> mroutes[routes/market.ts]
    app --> wroutes[routes/watchlist.ts]
    app --> sroutes[routes/sip.ts]
    mroutes --> prov[MarketDataProvider]
    wroutes --> prov
    prov --> feed[(market data feed)]
    classDef touched fill:#f96,color:#000
    class layout,shell,page,dash,client,sip,app,mroutes,wroutes,sroutes,prov touched
  ```
review_focus: |
  Hold the change to the 37 ACs: dashboard, SIP detail and the API endpoints that feed them; PostgreSQL persistence, auth and debit scheduling are out. Riskiest areas are the state machine in Dashboard (loading, error with retry, empty, default) and server-side validation of the $25 minimum. Two deliberate choices to not flag: in-memory repositories behind interfaces (a stated departure from ADR-0003, pending the open question) and the inline SVG chart instead of Chart.js.
