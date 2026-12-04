# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

перед рефакторингом или работой с кодом всегда читай файл spec.md

@AGENTS.md

`spec.md` is the project's technical reference: FSD rules and folder layout (section 4), domain model and API endpoints (5), auth (6), routes (7), open issues (9) and code conventions (10).

## Commands

- `npm run dev` — dev server (talks to the backend at `http://localhost:8001/api`)
- `npm run build` / `npm run start` — production build (`output: "standalone"`) and server
- `npm run lint` — ESLint (flat config in `eslint.config.mjs`); currently 0 errors / 0 warnings, keep it that way
- `npm run lint:fsd` — Steiger, checks FSD rules in `src/` (config in `steiger.config.ts`)

There is no test runner configured. Docker build needs the build arg `NEXT_PUBLIC_BACK_API_URL`; the image runs `node server.js` on port 3000.

Type-checking gotcha: stale `.next/dev/types/validator.ts` (written by `next dev`) can contain errors that make `tsc`/`next build` fail or silently skip checking. If that happens, delete `.next/dev` while the dev server is stopped.

## Architecture

Frontend-only Next.js 16 (App Router, React 19, Tailwind 4, shadcn/Radix UI, TanStack Query, axios) admin panel for a detection-rules / SIEM-style backend. UI text is in Russian. The code follows **Feature-Sliced Design**.

- Root `app/` is **routing only**: every `page.tsx`/`layout.tsx` is a thin server component that renders a view from `@/views/*` (or calls `redirect(routes.*)`). No markup, hooks or `"use client"` there.
- FSD layers live in `src/`: `app` → `views` → `widgets` → `features` → `entities` → `shared`. Import only downward; slices of the same layer never import each other; import a slice only through its `index.ts`. Entity-to-entity type references go through `@x` files (e.g. `@/entities/event/@x/incident`).
- The FSD `pages` layer is named `views` so Next doesn't treat `src/pages` as the Pages Router. Steiger doesn't know this name, so it doesn't check imports inside `views` — keep views importing only lower layers via public APIs.
- Alias `@/*` → `./src/*`. `@/app/*` is the FSD layer `src/app`, not the routing folder.
- `src/` must never import from the root `app/`.

Per-domain pattern (reference implementation: `rules`):
- `entities/<x>`: `model/types.ts`, `api/` (request functions, `<x>Keys` query-key factory, `useQuery` hooks), presentational `ui/` that receives actions via an `actions` slot or callbacks.
- `features/<x>-<action>`: `useMutation` hooks (invalidate only through `<x>Keys`, show `sonner` toasts) and their UI (buttons, forms, filters).
- `widgets/*`: compose entities + features and own screen state (pagination, applied filters, loading/error).
- `views/*`: page composition, receives route params as props.

Key infrastructure:
- `src/shared/api` — `axiosApi` with `withCredentials` (cookie auth). On a 401 it retries once after POSTing `/users/login` to refresh the session, otherwise redirects to `/login`.
- `src/shared/config` — `apiURL` (localhost:8001 in dev, `http://backend:8000/api` server-side in production, `/api` in the browser in production), `routes` (always use these instead of hardcoded URLs), `roleDashboardPaths`, `UserRole`.
- `src/shared/ui` — shadcn components (`npx shadcn add` writes here via `components.json`), `pagination`, `form` (`ArrayField`, `inputClass`…), `detail-fields` (`DetailField`/`DetailFieldList`/`DetailSection`), `page-header` (`PageHeader`, `pageStackClass`) and `search-input` (`SearchInput`). Every dashboard page starts with `PageHeader` (title + required description), then the search row, then filters/stats/table; side panels open below the search row; no page-level `max-w-*`/`mx-auto` (see spec.md §10).
- `src/app/providers` — QueryClient defaults (retry 1, no refetch on focus, 1 min staleTime).

Routing and auth:
- Route `params` in Next 16 are a Promise **and arrive URL-encoded** (like `useParams()`). Decode in the route file when the id is re-encoded downstream (`routes.*`, `encodeURIComponent` in API calls) — see the organizations and events routes.
- Auth is enforced client-side only: `app/(dashboard)/layout.tsx` → `src/app/layouts/DashboardLayout` → `src/app/guards/RoleGuard` (calls `useMe()`, redirects by role). There is no server-side protection; in Next 16 that would be `proxy.ts`, not `middleware.ts`.
- `redirect()` inside the `(dashboard)` layout responds with an in-stream `NEXT_REDIRECT` (HTTP 200), not a 307 — this is expected.
- Navigation follows the CERT-KG SIEM Figma design: sidebar items in `widgets/sidebar/config/menu.ts` (Главная, Raw data, Инциденты, Сценарии, Threat Intelligence = IOC, MITRE ATT&CK). Администрирование (`administrationMenu`) is a button pinned at the bottom that switches the sidebar into admin mode: the main items are fully replaced by Организации, Источники, Агенты Wazuh, Правила обнаружения, Правила корреляции, Правила подавления, Справочники, Нормализация, Качество данных, Активы, Аудит and Настройки движка, with a «‹ Администрирование» back button on top; the mode follows the route (admin routes → admin mode). Организации (formerly «Кампании») = `organization` entity (backend `/organizations`, route `/admin/organizations`; table lives in the section layout, the card opens as a right-hand panel like MITRE/IOC); Raw data = events (backend `/events/`, route `/admin/events`; the event card opens as an intercepted modal). Источники = `source` entity (backend `/sources`, route `/admin/sources`, design `public/images/sources.jpeg`; same table-plus-right-panel layout). `widgets` is at Steiger's 20-slice limit — `widgets/sources` is a slice group (`sources/list`, `sources/details`); group new widgets the same way. Агенты Wazuh = `wazuh-agent` entity (backend `GET /wazuh-agents/`, route `/admin/wazuh-agents`; table in the section layout, the agent card `GET /wazuh-agents/{id}` + `/activity` opens as a right-hand panel; widgets group `wazuh-agents/list|details`; filters and sort go to the API, search and paging are client-side). Правила обнаружения = `rule` entity (route `/admin/rules`, design `public/images/detect-rules.jpeg`; table-plus-right-panel, widgets group `rules/list`, `rules/details`; folders: `/detection-rule-folders/`, feature `rule-folder`). Both rule sections share the collapsible folder tree `shared/ui/folder-tree`. Правила корреляции = `correlation-rule` entity (route `/admin/correlation-rules`, design `public/images/correlation-rules.jpeg`; same layout, widgets group `correlation-rules/list|details`, features group `correlation-rule/upsert|delete|toggle-status|folder`; folder tree left of the table). Правила подавления = `suppression-rule` entity (backend `/supersession-rules`, route `/admin/supers`, design `public/images/suppression-rules.jpeg`; same table-plus-right-panel layout, widgets group `suppression-rules/list|details`, features group `suppression-rule/upsert|delete|toggle-status`). Качество данных = `data-quality` entity (backend `/data-quality/*`, route `/admin/data-quality`, design `public/images/data-quality.jpeg`; widgets group `data-quality/overview`). Активы = `asset` entity (backend `/assets`, route `/admin/assets`, design `public/images/assets.jpeg`; single page with create/edit dialog, widgets group `assets/list`, features group `asset/upsert|delete`), in the admin menu before Аудит. Аудит = engine audit journal (`GET /audits/engine`, design `public/images/audit.jpeg`, widgets group `engine-audit/journal`; client-side filtering/pagination since the response has no total). Аудит lives in the route group `app/(dashboard)/admin/(administration)` (no layout, no tab bar). Настройки движка = `engine-config` entity (backend `GET|PUT /engine-settings/`, `POST /engine-settings/validate`, `POST /engine-settings/reset`; responses follow `EngineSettingsResponseSchema` / `{success, settings}` / `{valid, settings}`; mutations put the returned settings into the query cache, `normalizeEngineSettings` fills missing fields with defaults), route `/admin/engine-settings`, design `public/images/engine.jpeg`; single form page, widgets group `engine-settings/editor`, features group `engine-settings/update|reset`. The entity is named `engine-config` because Steiger requires singular entity names. Справочники = route `/admin/references[?tab=]` in `app/(dashboard)/admin/(administration)` (design `public/images/attack-types-privilage-categories.jpeg`): tabs for attack types (`attack-type` entity, `/attack-types/` CRUD), scenario types (`correlation-rule` entity, `/correlation-rules/scenario-types` CRUD) and detection categories (`rule` entity, GET/POST only); widgets group `references/catalog`, features group `reference/attack-type|scenario-type|detection-category`; the value/label/description dialog is `shared/ui/reference-item-dialog`. Server views must not import values from `"use client"` modules — keep such constants in a plain `config/` file (see `widgets/references/catalog/config/tabs.ts`).
