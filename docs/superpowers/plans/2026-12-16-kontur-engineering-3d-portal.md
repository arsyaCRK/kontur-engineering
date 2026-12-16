# Kontur Engineering 3D Portal Implementation Plan

> **For agentic workers:** Tasks 2, 3, and 4 have zero overlapping files and are designed for parallel execution after Task 1 lands. Follow each task's `Interfaces` contract verbatim.

- **Goal:** Build the multi-page B2B engineering portal for **«КОНТУР ИНЖИНИРИНГ»** featuring a persistent procedural WebGL2 3D Digital Twin (with 2D SVG fallback), interactive maintenance configurator, audit request flow, and GitHub Pages SPA deployment.
- **Architecture:** Single-page React 19 app (`BrowserRouter` with `basename={import.meta.env.BASE_URL}`) hosting one persistent `<DigitalTwinViewport />` inside `PortalLayout`. The 3D chunk is `React.lazy`-loaded so non-3D entry routes do not download Three.js; once mounted, WebGL context persists across `/` and `/systems/:slug` with damped camera choreography and switches to `frameloop="never"` on non-3D routes. Domain data and feature flags (`FEATURE_FLAGS.fireSafety = false`) live strictly in `src/config/*` and `src/data/*`.
- **Tech Stack:** React 19, Vite, TypeScript (`strict: true`), Tailwind CSS v4, `@react-three/fiber@^9`, `@react-three/drei@^10`, Three.js (WebGL2), `react-router-dom`, `lucide-react`, `@fontsource/manrope`, `@fontsource/jetbrains-mono`, Vitest + React Testing Library + `jsdom`.
- **Spec:** `docs/superpowers/specs/2026-12-16-kontur-engineering-3d-portal-design.md`

---

## Global Constraints

- **Stack & Rendering:** React 19 + Vite + TypeScript `strict: true` + Tailwind CSS v4; `@react-three/fiber@^9` & `@react-three/drei@^10` over **WebGL2**; `dpr={[1, 2]}`; procedural 3D geometry only (no GLB/FBX/OBJ assets).
- **Self-Hosted Fonts:** `@fontsource/manrope` (UI/headings, Cyrillic) and `@fontsource/jetbrains-mono` (telemetry/IDs/metrics, `tabular-nums`). Zero external Google Fonts CDN requests.
- **Exact Palette Tokens:**
  - Surfaces & text: `--bg-canvas: #0A0D12`, `--bg-surface: #11161E`, `--bg-elevated: #18202B`, `--border-subtle: #263040`, `--text-primary: #F1F5F9`, `--text-muted: #94A3B8`.
  - Semantic systems (always paired with icon + label, WCAG AA): `power: #F59E0B`, `mechanics: #22D3EE`, `automation: #10B981`, `skud: #F97316`, `cctv: #3B82F6`, `fire-safety: #EF4444`.
  - Geometry: `2px–6px` radii, `1px solid #263040` borders, frosted HUD `backdrop-filter: blur(12px)` on `rgba(17, 22, 30, 0.78)`.
- **Feature Flag:** `FEATURE_FLAGS.fireSafety = false` by default. All UI, 3D, 2D SVG, configurator, cases, and routes must filter through `getVisibleSystems()` / `isSystemEnabled()`.
- **Anti-Goals:** No stock photos, no purple/indigo AI gradients, no backend/API, no hardcoded fake prices in configurator.
- **GitHub Pages SPA:** `vite.config.ts` reads `VITE_BASE_PATH` (default `'/'`) and generates `dist/404.html` at build time with `pathSegmentsToKeep` computed from resolved `base`; `index.html` restores the URL via `history.replaceState` before React mounts.

---

## Review Focus

1. **Non-root GitHub Pages reload (`/systems/power` under `VITE_BASE_PATH=/kontur-engineering/`):** Verify `dist/404.html` computes `pathSegmentsToKeep = 1` (and `0` for `/`) and `index.html` restores pathname + query + hash cleanly. *(Pinned to: Task 1 `src/build/__tests__/spa404.test.ts` + Task 5 dual-base build check.)*
2. **`fire-safety` leakage when `FEATURE_FLAGS.fireSafety === false`:** Verify zero references in header/mobile nav, footer, 3D HUD/meshes/POIs, 2D SVG, home matrix, configurator, cases filters, audit form, and that `/systems/fire-safety` renders `404`. *(Pinned to: Task 1 `systems.test.ts`, Task 2 `DigitalTwinViewport.test.tsx`, Task 3 `Header.test.tsx`, Task 4 `AppRoutes.test.tsx`.)*
3. **WebGL2 unavailable or `webglcontextlost`:** Verify pre-check + `ErrorBoundary` + `webglcontextlost` listener render interactive 2D SVG `<SchematicFallback />` instead of a blank screen or crash. *(Pinned to: Task 2 `DigitalTwinViewport.test.tsx`.)*
4. **Invalid/malicious `:slug` & empty configurator/form submissions:** Verify unknown or encoded slugs render `NotFoundPage`, configurator handles empty system selection gracefully without crashing or emitting fake prices, and audit form validates required fields with accessible `aria-live` feedback. *(Pinned to: Task 1 `configurator.test.ts`, Task 3 `AuditRequestForm.test.tsx`, Task 4 `AppRoutes.test.tsx`.)*
5. **Idle GPU burn, `prefers-reduced-motion`, & mobile scroll trap:** Verify `frameloop="never"` when `mode === 'paused'` or offscreen, reduced-motion disables idle fan/camera animations, and `320px` touch scroll is never blocked by the 3D canvas (`touch-action: pan-y`). *(Pinned to: Task 2 `DigitalTwinViewport.test.tsx`, Task 5 real browser audit at `320px`.)*

---

## Task 1: Project Scaffold, Config, Domain Data & GitHub Pages Build

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `index.html`, `src/index.css`
- Create: `src/build/spa404.ts`, `src/config/site.ts`, `src/config/features.ts`
- Create: `src/data/systems.ts`, `src/data/cases.ts`, `src/data/configurator.ts`
- Create: `.github/workflows/deploy-pages.yml`
- Test: `src/test/setup.ts`, `src/data/__tests__/systems.test.ts`, `src/data/__tests__/configurator.test.ts`, `src/build/__tests__/spa404.test.ts`

**Interfaces (Produces):**
```ts
// src/config/features.ts
export const FEATURE_FLAGS = { fireSafety: false } as const;
export type SystemSlug = 'skud' | 'cctv' | 'automation' | 'mechanics' | 'power' | 'fire-safety';
export type ViewMode = 'xray' | 'exploded' | 'solid';
export function isSystemEnabled(slug: string): slug is SystemSlug;

// src/config/site.ts
export interface SiteConfig {
  brandName: string;
  tagline: string;
  phone: string;
  dispatchPhone24x7: string;
  email: string;
  address: string;
  workHours: string;
  slaMetrics: ReadonlyArray<{ label: string; value: string; unit?: string }>;
}
export const SITE_CONFIG: SiteConfig;

// src/data/systems.ts
export interface PprSchedule {
  monthly: readonly string[];
  quarterly: readonly string[];
  seasonal: readonly string[];
}
export interface PoiTelemetry {
  id: string;
  label: string;
  metric: string;
  unit: string;
  status: 'nominal' | 'active';
  position: readonly [number, number, number];
}
export interface SystemDefinition {
  slug: SystemSlug;
  code: string;
  name: string;
  shortName: string;
  color: string;
  iconName: 'shield-check' | 'video' | 'cpu' | 'fan' | 'zap' | 'flame';
  levelLabel: string;
  summary: string;
  scope: readonly string[];
  ppr: PprSchedule;
  risks: ReadonlyArray<{ title: string; mitigation: string }>;
  sla: ReadonlyArray<{ label: string; value: string }>;
  cameraPreset: {
    position: readonly [number, number, number];
    target: readonly [number, number, number];
  };
  poiTelemetry: readonly PoiTelemetry[];
}
export function getVisibleSystems(): SystemDefinition[];
export function getSystemBySlug(slug: string): SystemDefinition | undefined;

// src/data/cases.ts
export type BuildingType = 'business-center' | 'warehouse' | 'industrial' | 'mixed-use';
export interface CaseStudy {
  id: string;
  title: string;
  objectType: BuildingType;
  objectTypeLabel: string;
  areaLabel: string;
  systems: readonly SystemSlug[];
  challenge: string;
  result: string;
  metrics: ReadonlyArray<{ label: string; value: string }>;
}
export function getVisibleCases(filterSlug?: SystemSlug | null): CaseStudy[];

// src/data/configurator.ts
export type AreaTier = 'under-5k' | '5k-20k' | '20k-50k' | 'over-50k';
export interface ConfiguratorInput {
  buildingType: BuildingType;
  areaTier: AreaTier;
  systems: readonly SystemSlug[];
}
export interface ConfiguratorResult {
  valid: boolean;
  teamSizeLabel: string;
  visitFrequency: string;
  responseSla: string;
  pprChecklist: ReadonlyArray<{ period: keyof PprSchedule; title: string; items: readonly string[] }>;
  summaryNote: string;
}
export interface AuditPrefillState {
  systems?: SystemSlug[];
  buildingType?: BuildingType;
  areaTier?: AreaTier;
  summaryNote?: string;
}
export function calculateMaintenancePlan(input: ConfiguratorInput): ConfiguratorResult;

// src/build/spa404.ts
export function computePathSegmentsToKeep(basePath: string): number;
export function createSpa404Html(basePath: string): string;
```

**Steps:**
- [ ] Initialize `package.json` (React 19, Vite, TS, Tailwind v4 + `@tailwindcss/vite`, `@react-three/fiber@^9`, `@react-three/drei@^10`, `three`, `@types/three`, `react-router-dom`, `lucide-react`, `@fontsource/manrope`, `@fontsource/jetbrains-mono`, Vitest, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`) and `tsconfig.json` (`strict: true`, `noUnusedLocals`, `noUnusedParameters`).
- [ ] Implement `src/build/spa404.ts` (`computePathSegmentsToKeep`, `createSpa404Html`) and wire a custom Vite `closeBundle` / `generateBundle` plugin in `vite.config.ts` that reads `VITE_BASE_PATH || '/'`, sets `base`, and emits `dist/404.html`. Add the matching `history.replaceState` restore script to `index.html`.
- [ ] Configure `vitest.config.ts`, `src/test/setup.ts` (`@testing-library/jest-dom`, `matchMedia` & `IntersectionObserver` defaults), and `src/index.css` (Tailwind v4 `@import "tailwindcss";`, `@fontsource/manrope` & `@fontsource/jetbrains-mono` weights, CSS custom properties for exact palette tokens, `tabular-nums`, `:focus-visible`).
- [ ] Author `src/config/features.ts`, `src/config/site.ts`, `src/data/systems.ts` (all 6 systems including `fire-safety`, realistic Russian engineering PПР/SLA/telemetry, exact hexes), `src/data/cases.ts` (4–5 B2B cases filtered via `isSystemEnabled`), and `src/data/configurator.ts` (deterministic brigade/visit/PПР calculation, zero prices, filters disabled systems).
- [ ] Add `.github/workflows/deploy-pages.yml` (`push` to `main` + `workflow_dispatch`, builds with `VITE_BASE_PATH="/${{ github.event.repository.name }}/"`, deploys via `configure-pages` / `upload-pages-artifact` / `deploy-pages`).
- [ ] Write unit tests:
  - `src/data/__tests__/systems.test.ts`: asserts `getVisibleSystems()` returns 5 systems excluding `fire-safety`, `getSystemBySlug('fire-safety')` returns `undefined`, `getSystemBySlug('power')` returns valid definition with `#F59E0B`, and `getVisibleCases()` strips disabled system tags.
  - `src/data/__tests__/configurator.test.ts`: asserts empty systems returns `valid: false`; valid input computes brigade/visits/PПР checklist with no currency symbols (`₽`/`$`/`€`); passing `'fire-safety'` is ignored when disabled.
  - `src/build/__tests__/spa404.test.ts`: asserts `computePathSegmentsToKeep('/') === 0`, `computePathSegmentsToKeep('/kontur-engineering/') === 1`, `computePathSegmentsToKeep('/a/b/') === 2`, and `createSpa404Html` embeds exact `pathSegmentsToKeep` value.
- [ ] Verify: `npm install && npx tsc --noEmit && npm test -- src/data src/build`.

---

## Task 2: Persistent 3D Digital Twin & 2D SVG Fallback (`src/components/twin/*`)

> Parallel with Tasks 3 & 4 after Task 1 completes.

**Files:**
- Create: `src/components/twin/types.ts`, `src/components/twin/TwinContext.tsx`, `src/components/twin/webgl.ts`
- Create: `src/components/twin/BuildingModel.tsx`, `src/components/twin/CameraRig.tsx`, `src/components/twin/PoiMarkers.tsx`
- Create: `src/components/twin/DigitalTwinCanvas.tsx` (default export for `React.lazy`)
- Create: `src/components/twin/SchematicFallback.tsx`, `src/components/twin/TwinHud.tsx`, `src/components/twin/DigitalTwinViewport.tsx`
- Test: `src/components/twin/__tests__/DigitalTwinViewport.test.tsx`

**Interfaces (Consumes Task 1; Produces):**
```ts
// src/components/twin/types.ts
export type TwinViewportMode = 'hero' | 'system' | 'paused';
export interface DigitalTwinViewportProps {
  mode: TwinViewportMode;
  routeSystemSlug?: SystemSlug | null;
}

// src/components/twin/TwinContext.tsx
export interface TwinState {
  activeSystem: SystemSlug | null;
  viewMode: ViewMode;
  setActiveSystem: (slug: SystemSlug | null) => void;
  setViewMode: (mode: ViewMode) => void;
  resetView: () => void;
}
export function TwinProvider(props: { children: React.ReactNode }): JSX.Element;
export function useTwin(): TwinState;

// src/components/twin/webgl.ts
export function isWebGL2Available(): boolean;
export function prefersReducedMotion(): boolean;

// src/components/twin/DigitalTwinViewport.tsx
export function DigitalTwinViewport(props: DigitalTwinViewportProps): JSX.Element;
```

**Steps:**
- [ ] Implement `types.ts`, `TwinContext.tsx` (default `viewMode = 'xray'`, syncs `activeSystem` when `routeSystemSlug` changes on `/systems/:slug`), and `webgl.ts` (safe `document.createElement('canvas').getContext('webgl2')` check + `prefers-reduced-motion: reduce` listener).
- [ ] Build procedural `BuildingModel.tsx` on a subtle CAD coordinate grid with studio key + rim + hemisphere lighting:
  - Level `-1` (Basement): `power` (ГРЩ, input cells, АВР, vertical busbars `#F59E0B`), `mechanics` (ИТП heat exchangers/pumps + drainage pump station `#22D3EE`).
  - Level `+1` (Lobby): `skud` (turnstiles, readers, access zone perimeter `#F97316`), `cctv` (cameras + translucent cobalt `#3B82F6` FOV cones).
  - Levels `+2..+4` (Typical floors): `power` floor panels/riser, `mechanics` HVAC ducts/fan-coils, `automation` central BMS rack + emerald `#10B981` vertical backbone spanning `-1..+5`.
  - Level `+5` (Roof): `mechanics` chillers/AHUs with rotating fan blades (paused under `prefers-reduced-motion`) and cyan chilled-water risers.
  - Conditional `fire-safety` layer (`#EF4444`): mounted **only** when `isSystemEnabled('fire-safety')` is `true` (detectors/sounders `-1..+4`, ППКП at `+1`, vertical loop).
  - Support `xray` (translucent architectural shell + crisp floor/column edges), `exploded` (smooth damped vertical floor separation), and `solid` (opaque architectural facade with glazing), plus layer dimming for non-selected systems.
- [ ] Build `CameraRig.tsx` (`OrbitControls` + damped `useFrame` lerp to active system `cameraPreset` or default isometric overview; snaps immediately under `prefers-reduced-motion`) and `PoiMarkers.tsx` (`<Html>` telemetry cards from `@react-three/drei` shown for active system, styled in JetBrains Mono `tabular-nums`).
- [ ] Build `DigitalTwinCanvas.tsx` (default export for `React.lazy`): `<Canvas dpr={[1, 2]} frameloop={isPaused ? 'never' : 'always'} gl={{ antialias: true, powerPreference: 'high-performance' }}>`, attaches `webglcontextlost` listener to trigger fallback.
- [ ] Build `SchematicFallback.tsx` (interactive 2D architectural cross-section SVG with `-1..+5` levels, clickable visible systems from `getVisibleSystems()`, active system highlight + telemetry readout, respects `FEATURE_FLAGS.fireSafety`).
- [ ] Build `TwinHud.tsx` (frosted glass overlay: `Рентген` / `Разрез` / `Фасад` view-mode buttons, visible system layer toggles with icon + color dot + label, «Все системы» reset button, touch-friendly sizing) and `DigitalTwinViewport.tsx`:
  - Wraps lazy `DigitalTwinCanvas` in a React `ErrorBoundary` + `Suspense` (showing `SchematicFallback` as fallback on `!isWebGL2Available()`, context loss, or render error).
  - Tracks visibility via `IntersectionObserver` + `mode === 'paused'` to set `frameloop="never"`.
  - Sets `touch-action: pan-y` on mobile viewport container (and explicit orbit lock/unlock toggle or non-blocking touch handling) so `320px` vertical page scroll is never trapped.
  - When `mode === 'paused'`, hides container (`hidden` / `aria-hidden="true"`) without unmounting `<Canvas>` so WebGL context survives route transitions.
- [ ] Write `src/components/twin/__tests__/DigitalTwinViewport.test.tsx`:
  - Renders 2D SVG `SchematicFallback` when `isWebGL2Available()` is `false` and when `ErrorBoundary` catches a canvas throw.
  - HUD and 2D SVG render 5 visible systems and exclude `fire-safety`.
  - Switching view mode (`xray` → `exploded` → `solid`) and selecting a system updates `aria-pressed` and telemetry output.
  - Passing `mode="paused"` hides the stage (`aria-hidden="true"`) and sets paused/idle state (`data-frameloop="never"`).
- [ ] Verify: `npx tsc --noEmit && npm test -- src/components/twin`.

---

## Task 3: Layout Shell, Persistent 3D Host & Shared UI (`src/components/layout/*`, `src/components/ui/*`)

> Parallel with Tasks 2 & 4 after Task 1 completes. Consumes `DigitalTwinViewport` by its Task 2 interface.

**Files:**
- Create: `src/components/ui/SystemIcon.tsx`, `src/components/ui/SectionHeader.tsx`, `src/components/ui/AuditRequestForm.tsx`
- Create: `src/components/layout/Header.tsx`, `src/components/layout/Footer.tsx`, `src/components/layout/PortalLayout.tsx`
- Test: `src/components/layout/__tests__/Header.test.tsx`, `src/components/ui/__tests__/AuditRequestForm.test.tsx`

**Interfaces (Consumes Task 1 & Task 2 `DigitalTwinViewport`; Produces):**
```ts
// src/components/ui/SystemIcon.tsx
export function SystemIcon(props: { name: SystemDefinition['iconName']; className?: string; color?: string }): JSX.Element;

// src/components/ui/SectionHeader.tsx
export function SectionHeader(props: { eyebrow: string; title: string; subtitle?: string; as?: 'h1' | 'h2' }): JSX.Element;

// src/components/ui/AuditRequestForm.tsx
export interface AuditRequestFormProps {
  prefill?: AuditPrefillState;
}
export function AuditRequestForm(props: AuditRequestFormProps): JSX.Element;

// src/components/layout/PortalLayout.tsx
export function PortalLayout(): JSX.Element; // Renders Header, persistent DigitalTwinViewport slot, <Outlet />, Footer
```

**Steps:**
- [ ] Implement `SystemIcon.tsx` (maps `SystemDefinition['iconName']` to `lucide-react` icons) and `SectionHeader.tsx` (technical eyebrow in JetBrains Mono + strict semantic `h1`/`h2`).
- [ ] Implement `Header.tsx` (brand link to `/`, desktop nav: `Системы` dropdown populated strictly from `getVisibleSystems()`, `Комплексное ТО`, `Кейсы`, `О компании`, `Контакты`, primary CTA «Запросить аудит», accessible mobile drawer with `aria-expanded` & Escape close) and `Footer.tsx` (brand, dispatch 24/7 phone from `SITE_CONFIG`, visible system links from `getVisibleSystems()`, legal placeholder notice).
- [ ] Implement `PortalLayout.tsx`:
  - Uses `useLocation()` + `matchPath('/systems/:slug', pathname)` to compute `mode`:
    - `pathname === '/'` → `mode = 'hero'`, `routeSystemSlug = null`.
    - `match` where `isSystemEnabled(match.params.slug ?? '')` → `mode = 'system'`, `routeSystemSlug = match.params.slug`.
    - Otherwise → `mode = 'paused'`, `routeSystemSlug = null`.
  - Mounts `<TwinProvider>` and a single persistent `<DigitalTwinViewport mode={mode} routeSystemSlug={routeSystemSlug} />` inside the layout shell above `<Outlet />` (full-height hero/system stage when active, `hidden` when `paused`) so WebGL never unmounts on route changes and never loads on direct visits to non-3D routes (lazy chunk only imported when `mode !== 'paused'`).
- [ ] Implement `AuditRequestForm.tsx`:
  - Fields: organization name (required), contact person (required), phone or email (required, format-validated), building type select, area tier select, multi-select checkboxes of `getVisibleSystems()`, comment/summary textarea.
  - Accepts `prefill?: AuditPrefillState` (filters out disabled systems via `isSystemEnabled`).
  - Client-side validation with inline error messages linked via `aria-describedby`; on valid submit generates deterministic-format request ID `KI-2026-XXXX` and announces confirmation in an `aria-live="polite"` status region.
- [ ] Write tests:
  - `src/components/layout/__tests__/Header.test.tsx`: renders all 5 visible systems in nav, never renders `Пожарная сигнализация` / `fire-safety`, toggles mobile menu cleanly.
  - `src/components/ui/__tests__/AuditRequestForm.test.tsx`: blocks empty submit with accessible error messages, applies `prefill` state (ignoring disabled `fire-safety`), submits valid form and renders `KI-2026-` confirmation ID inside `aria-live`.
- [ ] Verify: `npx tsc --noEmit && npm test -- src/components/layout src/components/ui`.

---

## Task 4: Multi-Page Portal Views & Routing (`src/pages/*`, `src/App.tsx`, `src/main.tsx`)

> Parallel with Tasks 2 & 3 after Task 1 completes. Consumes Task 3 UI/layout contracts.

**Files:**
- Create: `src/pages/HomePage.tsx`, `src/pages/SystemDetailPage.tsx`, `src/pages/ComprehensivePage.tsx`, `src/pages/CasesPage.tsx`, `src/pages/AboutPage.tsx`, `src/pages/ContactsPage.tsx`, `src/pages/NotFoundPage.tsx`
- Create: `src/App.tsx`, `src/main.tsx`
- Test: `src/pages/__tests__/AppRoutes.test.tsx`

**Interfaces (Consumes Tasks 1 & 3; Prefill Handoff Contract):**
- Navigating to `/contacts` supports **both**:
  1. `navigate('/contacts', { state: prefill satisfies AuditPrefillState })` (primary from `/comprehensive` and `/systems/:slug`).
  2. Query-string fallback `/contacts?system=power` or `/contacts?systems=power,mechanics` (validated via `isSystemEnabled`).
- `ContactsPage` merges `location.state as AuditPrefillState | null` with URL search params and passes the sanitized `AuditPrefillState` into `<AuditRequestForm prefill={prefill} />`.

**Steps:**
- [ ] Build `HomePage.tsx`: Hero copy + CTA («Запросить аудит» → `/contacts`, «Комплексное ТО» → `/comprehensive`) paired with the persistent `hero` 3D stage, SLA metrics strip from `SITE_CONFIG`, technical engineering index of `getVisibleSystems()` (links to `/systems/:slug`), workflow band (`Аудит → ППР → Диспетчеризация 24/7`), comprehensive maintenance banner, and final audit CTA. Ensure single `<h1>`.
- [ ] Build `SystemDetailPage.tsx`: reads `:slug` via `useParams()`, resolves `getSystemBySlug(slug ?? '')`; if `undefined` (unknown, malformed, or disabled `fire-safety`), returns `<NotFoundPage />`. Renders technical passport header (`<h1>`), scope of equipment list, accessible ППР tabs (`Ежемесячно` / `Ежеквартально` / `Сезонно`), prevented risks table, system SLA metrics, and CTA linking to `/contacts` with `{ state: { systems: [system.slug], summaryNote } }` + `?system=${system.slug}`.
- [ ] Build `ComprehensivePage.tsx`: single-contract benefits + interactive maintenance configurator (4 building types × 4 area tiers × `getVisibleSystems()` toggles) powered by `calculateMaintenancePlan()`. Displays recommended brigade size, visit schedule, response SLA, consolidated ППР checklist (**no prices**), and button transferring `AuditPrefillState` to `/contacts`.
- [ ] Build `CasesPage.tsx` (filter bar over `getVisibleSystems()` + case technical cards via `getVisibleCases(activeFilter)`), `AboutPage.tsx` (engineering methodology, ППР discipline, 24/7 dispatch architecture, safety certifications), `ContactsPage.tsx` (contacts from `SITE_CONFIG` + `<AuditRequestForm prefill={resolvedPrefill} />`), and `NotFoundPage.tsx` (404 status, links to `/` and visible systems).
- [ ] Wire `src/App.tsx` (`BrowserRouter` with `basename={import.meta.env.BASE_URL}`, nested `<Route element={<PortalLayout />}>` covering `/`, `/systems/:slug`, `/comprehensive`, `/cases`, `/about`, `/contacts`, `*`) and `src/main.tsx` (imports `src/index.css` and mounts `<App />`).
- [ ] Write `src/pages/__tests__/AppRoutes.test.tsx` (using `MemoryRouter` around route tree):
  - All 5 enabled systems (`/systems/skud`, `cctv`, `automation`, `mechanics`, `power`), `/comprehensive`, `/cases`, `/about`, `/contacts` render expected `<h1>` headings.
  - `/systems/fire-safety`, `/systems/unknown`, `/systems/%3Cscript%3E`, and `/nonexistent` render `NotFoundPage` (404).
  - `/comprehensive` configurator calculates ППР summary without prices and navigates to `/contacts` with prefilled systems and summary note.
  - `/contacts?system=power` prefills `power`; `/contacts?system=fire-safety` ignores disabled system.
- [ ] Verify: `npx tsc --noEmit && npm test -- src/pages`.

---

## Task 5: Cross-Vendor Verification, Real Browser Audit & GitHub Pages Release

> Runs after Tasks 1–4 are merged.

**Steps:**
- [ ] Run full static & test verification:
  ```bash
  npx tsc --noEmit
  npm test
  ```
- [ ] Run dual-base production builds and verify `dist/404.html`:
  ```bash
  VITE_BASE_PATH=/ npm run build
  grep -n "pathSegmentsToKeep = 0" dist/404.html
  VITE_BASE_PATH=/kontur-engineering/ npm run build
  grep -n "pathSegmentsToKeep = 1" dist/404.html
  ```
- [ ] Perform cross-vendor code review (Claude Opus 5.5 Medium) focusing on the 5 `Review Focus` items above; fix any findings and re-run `npx tsc --noEmit && npm test`.
- [ ] Run real browser audit against `npm run preview` at viewports `320x812`, `768x1024`, and `1440x900`:
  - Capture screenshots for each viewport and inspect visually.
  - Assert `0` browser console errors and `0` WebGL errors.
  - Assert no horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`) at `320px`.
  - Verify 3D view modes (`Рентген`, `Разрез`, `Фасад`), layer isolation, camera fly-to, POI telemetry, and persistent context when navigating `/` → `/systems/power` → `/cases` → `/`.
  - Verify `320px` vertical page scroll is not trapped over the 3D viewport.
  - Verify Cyrillic `Manrope` / `JetBrains Mono` loaded (no Google Fonts network requests), WCAG AA contrast, and `prefers-reduced-motion: reduce` behavior.
- [ ] Commit all verified files with a clean git history, confirm `gh` auth and target repository name (`kontur-engineering` default) with the user, push `main`, and verify GitHub Pages workflow deployment and live deep-link reload (`/systems/power`).
