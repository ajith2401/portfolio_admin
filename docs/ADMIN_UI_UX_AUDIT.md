# Portfolio Admin — Comprehensive UI/UX, Functional, Editorial & Engineering Audit

**Audit Date:** November 26, 2026  
**Primary Repository:** `ajith2401/portfolio_admin` (audited at commit `454371e` on `main`, with ancestor `dba696a` on `feature/portfolio-admin-editorial-studio`)  
**Companion Repository:** `ajith2401/portfolio` (public consumer contract & renderers inspected via GitHub API)  
**Evidence Directory:** [`docs/audit/ui-ux/`](./audit/ui-ux/) (34 multi-viewport & multi-route screenshots)

---

## Scope, Methodology & Verification Boundaries

### What Was Verified Directly
1. **Source Code & Git History (`portfolio_admin`):** Full read-only inspection of all App Router pages, layouts, components, Tiptap/Markdown editors, stores, API routes, Mongoose schemas, `src/lib/content-contract/*`, `src/proxy.js`, `globals.css`, `tailwind.config.mjs`, `next.config.mjs`, `package.json`, and git history (`dba696a^`, `dba696a`, `454371e`).
2. **Public Contract (`ajith2401/portfolio`):** Read-only inspection of `WritingContent.jsx`, `structured.jsx`, `markdown.jsx`, `MarkdownRenderer.js`, `TechBlogPostClient.jsx`, `ProjectDetailClient.js`, `BookDetailClient.jsx`, and legacy form components.
3. **Automated Checks (without modifying repo files):**
   - `npm test`: **184 passed, 0 failed, 1 skipped** (`tests/writing-model.test.mjs` skipped unless `MONGODB_TEST_URI` is set).
   - `MONGODB_TEST_URI=mongodb://127.0.0.1:27118/admin_test_model node --test tests/writing-model.test.mjs`: **1/1 passed** against local throwaway `mongod`.
   - `npm run lint`: **0 errors, 43 warnings** (primarily `react-hooks/set-state-in-effect`, `no-unused-vars`, `@next/next/no-img-element`).
   - `npm run check-types` (`tsc --noEmit`): **exited with code 1** (prints TypeScript CLI help because no `tsconfig.json` exists; repo uses `jsconfig.json`).
   - `tests/e2e/run.sh` against throwaway local `mongod` (`127.0.0.1:27118/admin_audit_tmp`): **30/30 Playwright tests passed** (covers only `/admin/writings`, `/admin/writings/new`, `/admin/writings/[id]`).
4. **Disposable Local Browser Audit (`next start`, port `3419`, synthetic data):** Read-only Playwright inspection across `/login`, `/`, `/admin`, `/admin/writings`, `/admin/writings/[id]` (Tiptap Tamil poem + legacy Markdown), `/admin/tech-blog`, `/admin/projects`, `/admin/analytics`, `/admin/settings`, and `/studio` across all 7 requested viewports (`1920×1080`, `1440×900`, `1366×768`, `1024×768`, `820×1180`, `390×844`, `360×800`), light vs. `prefers-color-scheme: dark`, computed styles, `axe-core` WCAG 2.1 AA scans, console errors, and HTTP responses.

### Live Production Browser Limitation
- **Live Chrome DevTools Session Unavailable:** Attempting to connect to the live authenticated Chrome browser (`https://admin.ajithkumarr.com/admin`) via `chrome_devtools` MCP failed with `ENOENT` on `/Users/ajithkumarr/Library/Application Support/Google/Chrome/DevToolsActivePort` (Chrome remote debugging is not enabled at `chrome://inspect/#remote-debugging`).
- **Unauthenticated Production HTTP Verification:** `curl -sI` confirmed `https://admin.ajithkumarr.com/admin` and `/admin/writings` return `HTTP/2 307` redirecting to `/login`, and `/login` returns `HTTP/2 200` with strict security headers (`CSP`, `X-Frame-Options: DENY`, `HSTS`).
- **Impact:** Authenticated live production runtime inspection could not be performed; all authenticated browser observations below come from the disposable local `next start` build of `HEAD` (`454371e`) with synthetic data, supplemented by git history (`dba696a^`) to explain the pre-refactor production screenshots.

---

## A. Executive Assessment

### Overall Quality Verdict
**Portfolio Admin is an application in transition with a strong backend/content-contract core for `Writings`, wrapped in a fragmented, incomplete, and uneven UI layer.**

The engineering team recently built an impressive foundation for literary writings: a framework-free shared content contract (`src/lib/content-contract/*`), an optimistic-locking Tiptap v3.35 editor (`RichEditor.jsx`) with a custom `Poem` node, Tamil grapheme/NFC/word-count utilities, safe server-side rendering in `portfolio`, and a unified light shell (`dba696a`). **However, the application as a whole does not yet behave or feel like one coherent editorial publishing studio.**

### 5 Core Problems Across the Platform
1. **Three Disconnected Visual & Architectural Worlds:**
   - **Modern Shell (`/admin`, `/admin/writings`, `/admin/settings`):** Hardcoded light-mode Tailwind (`bg-gray-50`, `bg-white`, `blue-600` accents) introduced in `dba696a`.
   - **Legacy Dashboard Modules (`/admin/tech-blog`, `/admin/projects`, `/admin/analytics`):** Still use old Redux Toolkit Query + `redux-persist`, hand-rolled UI primitives (`src/components/ui/*`), modal-only regex Markdown editors, and `bg-gray-900` / `bg-green-500` styling.
   - **Standalone `/studio` (Poetry Studio):** A gorgeous warm-parchment editorial design (`#F4F1EA`, `#7A2E2E`, `Tiro Tamil`, `Playfair Display`) that is completely unlinked from `/admin` and broken on mobile (`390×844`).
2. **Severe Runtime Crashes & Broken Modules Discovered Live:**
   - **Tech Blog & Project Edit Crash:** Opening Edit on any Tech Blog or Project without an `images` object throws `TypeError: Cannot read properties of undefined (reading 'medium')` (`TechBlogEditor.js:510`, `ProjectEditor.js:469`), crashing the entire page to Next.js's error screen.
   - **Tech Blog Create Fails Validation Silently:** `TechBlogSchema` marks `metaDescription` as `required`, but `TechBlogEditor.js` has no `metaDescription` input. `ContentSection.js` awaits RTK mutations without `.unwrap()`, so a 400 error closes the modal and logs success anyway (and its `alert` state is never rendered!).
   - **Analytics Page Returns HTTP 500:** `GET /api/analytics` throws `TypeError: item.pageViews.reduce is not a function` because `AnalyticsSchema.pageViews` is a Mongoose `Map`, not an array—and even if it didn't throw, `AnalyticsDashboard.js` reads mismatched property names (`dailyData` vs `pageViewsData`, `contentStats` vs `contentCreation`) and `analytics/route.js` hardcodes fake `bounceRate: 42` and `avgSessionDuration: '2m 45s'`.
   - **CSP Blocks Fallback Social Card Preview:** `SearchSharingPanel.jsx` loads `https://www.ajithkumarr.com/opengraph-image.jpg`, which is blocked by `next.config.mjs`'s own `img-src` CSP directive.
3. **Markdown Authoring Still Lives in Tech Blog, Projects & Books:** While `Writing` retired its Markdown form (`03b978a`, `dba696a`), `TechBlogEditor.js`, `ProjectEditor.js`, and `Book` (`poems[].content`, `description`) remain raw `<textarea>` + regex Markdown workflows without Tiptap, optimistic locking, slug history, or public revalidation.
4. **No Working Theme System (Light / Dark / System):** `tailwind.config.mjs` specifies `darkMode: 'class'`, `globals.css` defines `[data-theme='dark']`, `package.json` installs `next-themes` (never imported), `ThemeProvider` / `ThemeToggleButton` exist in `src/components/` (never mounted), and every admin view hardcodes `bg-white` / `bg-gray-50` / `text-gray-900`. Dark preference has zero visual effect.
5. **Major Editorial Workflow Gaps:** Authors cannot **delete** a writing from the UI, cannot edit **tags**, **featured/trending**, or **featured image** on a writing, have no UI for **Books** (even though `/api/books` exists!), have no UI for **Comment moderation** (all reader comments stay `pending` forever), and have no **Global Search / Command Palette / Keyboard Navigation** across modules.

### Highest-Priority Risks
| Risk | Severity | Impact |
|---|---|---|
| Production crash on TechBlog/Project Edit (`images.medium`) & silent save failure | **Critical** | Data loss / blocked publishing in non-Writing modules |
| `/api/analytics` HTTP 500 + hardcoded fake metrics (`bounceRate: 42`) | **High** | Dead Analytics page & misleading metrics |
| Production deployment drift (`dba696a` vs live `admin.ajithkumarr.com`) | **High** | Screenshots show pre-`dba696a` split light/dark UI still live or recently replaced |
| TechBlog/Project title edits mutate `slug` & skip `notifyPortfolio` | **High** | Broken public URLs & stale public cache |
| `Project.PUT` deletes old Cloudinary images *before* new upload/DB save succeeds | **High** | Permanent image loss on failed edit |
| Missing `<h1>`, nested `<main>`, unlabeled icon buttons, low-contrast text | **Medium–High** | Fails WCAG 2.2 AA across Dashboard, Tech Blog, Projects, Login, Studio |

---

## B. Application Inventory

### 1. Routes (`src/app/`)
| Route | File | Auth (`src/proxy.js`) | Purpose & Current State |
|---|---|---|---|
| `/` | `src/app/page.js` | **Unprotected** | Dead placeholder (`"Admin Dashboard — Only accessible to authenticated users"`). No redirect to `/admin` or `/login`. |
| `/login` | `src/app/login/page.js` | Public | Minimal unlabelled email/password form (`bg-blue-500`, `console.log` on redirect, no loading state, no theme). |
| `/admin` | `src/app/admin/page.js` | Protected (`token`) | Overview dashboard (`DashboardStats`) with totals, quick actions, and 8-item recent feed. |
| `/admin/writings` | `src/app/admin/writings/page.js` | Protected | Literary writing library (`Library.jsx`): status counts, filters, search, 20/page list. |
| `/admin/writings/[id]` | `src/app/admin/writings/[id]/page.js` | Protected | `WritingStudio.jsx` (`id === "new"` or ObjectId): Tiptap editor, Preview, Search & Sharing, or `LegacyView` for Markdown. |
| `/admin/tech-blog` | `src/app/admin/tech-blog/page.js` | Protected | `ContentSection` (`type="tech-blog"`): RTK Query grid/list + modal regex Markdown editor (`TechBlogEditor`). |
| `/admin/projects` | `src/app/admin/projects/page.js` | Protected | `ContentSection` (`type="projects"`): RTK Query grid/list + modal regex Markdown editor (`ProjectEditor`). |
| `/admin/analytics` | `src/app/admin/analytics/page.js` | Protected | `AnalyticsSection` -> `AnalyticsDashboard` (Recharts). Currently fails with HTTP 500. |
| `/admin/settings` | `src/app/admin/settings/page.js` | Protected | Honest placeholder: shows signed-in name, Logout button, and link to public site. |
| `/studio` | `src/app/studio/page.js` | Protected | Standalone **Poetry Studio** (typeset poem image exporter: PNG/JPG 3×, Tiro Tamil, paper physics). Unlinked from `AdminShell`. |
| `/create-writing` | `src/app/create-writing/page.js` | Protected | Redirects to `/admin/writings/new` (retired Markdown route). |
| `/shipping-delivery` | `src/app/shipping-delivery/page.js` | Public | Calls `notFound()` (placeholder). |

### 2. API Surface (`src/app/api/`)
- **Auth:** `POST /api/login`, `POST /api/logout`.
- **Dashboard & Analytics:** `GET /api/stats`, `GET /api/analytics`.
- **Writings:** `GET/POST /api/writings`, `GET/PUT/DELETE /api/writings/[id]`, `GET/POST /api/writings/[id]/comments`, `POST /api/writings/[id]/rate` (410 Gone).
- **Tech Blog:** `GET/POST /api/tech-blog`, `GET/PUT/DELETE /api/tech-blog/[id]`, `GET /api/tech-blog/category/[category]`, `GET/POST /api/tech-blog/[id]/comments`, `POST /api/tech-blog/[id]/rate` (410 Gone).
- **Projects:** `GET/POST /api/projects`, `GET/PUT/DELETE /api/projects/[id]`, `GET/POST /api/projects/[id]/comments`, `POST /api/projects/[id]/rate` (410 Gone).
- **Books (No Admin UI!):** `GET/POST /api/books`, `GET/PUT/PATCH/DELETE /api/books/[id]`.
- **Media:** `POST /api/upload-image`, `DELETE /api/delete-image` (Writings-only, unused by UI!).
- **Public/Misc:** `POST/GET /api/subscribe` (and `Order`, `PhotoService`, `Otp` models exist with no active admin UI).

### 3. Major Shared Components & Dead/Duplicate Inventory
- **Active Shell & Studio:** `AdminShell.jsx`, `DashboardStats.js`, `Library.jsx`, `WritingStudio.jsx`, `RichEditor.jsx`, `PreviewPane.jsx`, `SearchSharingPanel.jsx`, `LegacyView.jsx`.
- **Legacy Dashboard Modules:** `ContentSection.js`, `ContentGrid.js`, `ContentList.js`, `Pagination.js`, `AnalyticsSection.js`, `AnalyticsDashboard.js`, `TechBlogEditor.js`, `ProjectEditor.js`.
- **UI Primitives (`src/components/ui/`):** Hand-rolled `dialog.jsx`, `alert-dialog.jsx`, `select.jsx`, `tabs.jsx`, `button.jsx`, `badge.jsx`, `card.jsx`, `input.jsx`, `table.jsx`, `SingleImageUpload.jsx` (also duplicated inline inside `TechBlogEditor.js`!).
- **Dead / Orphaned Code:** `ThemeProvider` (`themeProvider.js`), `ThemeToggleAnimated` (`ThemeToggleButton.js`), `WritingGrid.js`, `src/components/button.js`, `BackgroundVectors.js`, `DecorativeLine.js`, `OptimizedImage.js`, `CategorySelect.js`, `StatusSelect.js`, `src/app/admin/Dashboard/lib/api.js`, `src/app/admin/Dashboard/lib/utils.js`, `src/store/customStoreForm.js`, `src/store/seWritingStore.js`, `src/store/seWritingStore.js.js`.

---

## C. Screenshot-Based Assessment (Baseline Evidence vs. Current `main`)

The two baseline screenshots from **November 26, 2026** (`https://admin.ajithkumarr.com/admin` and `/admin/writings`) captured the **pre-`dba696a` codebase** (verified against `git show dba696a^:...`). Tracing every visible inconsistency to actual source code explains *why* they looked like two completely different products:

1. **Why Dashboard was light/serif with a sidebar while Writing Library was dark without a sidebar:**
   - Before `dba696a`, `/admin` rendered `src/app/admin/Dashboard/index.js` + `Sidebar.js` (a single-page client app with `useState('dashboard')`, white `bg-white` cards, and `src/app/layout.js` / `globals.css` serif/neuromorphic styling), whereas `/admin/writings` sat outside `Dashboard/index.js` with **no shared layout** (`src/app/admin/layout.js` did not mount `AdminShell`!).
   - Before `dba696a`, `Library.jsx` hardcoded `min-h-screen bg-gray-900 text-gray-100` (`WritingStudio.jsx` also hardcoded `bg-gray-950 text-gray-100`) because the Tiptap editorial suite was originally built standalone in dark mode while the old Dashboard stayed light.
2. **Why there was no theme switch:** Neither the old `Sidebar.js` nor the new `AdminShell.jsx` mounts `ThemeProvider` or `ThemeToggleAnimated`. `globals.css` used `[data-theme='dark']`, `tailwind.config.mjs` used `darkMode: 'class'`, and `next-themes` was installed but unused.
3. **Why the Dashboard Recent Activity area was empty:** Before `dba696a`, `DashboardStats.js` rendered a static placeholder or empty box without fetching recent items from `/api/stats`. Commit `dba696a` added `recent` to `/api/stats` (up to 8 items across Writings/TechBlog/Projects).
4. **Why Writing rows are dense, repetitive, and full of `Legacy` badges:** `Library.jsx` still renders single-line horizontal flex rows (`flex-wrap items-center gap-x-3`) with raw `Legacy` pills for every `contentFormat !== 'tiptap'` document and `Same title` pills for duplicate titles on the current page.
5. **What `dba696a` fixed vs. what remains unfixed on `main`:** `dba696a` unified the sidebar (`AdminShell.jsx`), switched `Library.jsx` and `WritingStudio.jsx` to light mode, split `/admin/tech-blog`, `/projects`, `/analytics`, `/settings` into real Next.js routes, and removed `MarkdownEditor.jsx` / `MarkdownRenderer.jsx`. **However**, `dba696a` left behind dark-mode hover leftovers (`hover:text-gray-200` on white tabs, `hover:text-white` on white outline headings), did not touch `TechBlogEditor`/`ProjectEditor`/`Analytics`, did not implement light/dark/system themes, and did not redesign the editorial UX.

---

## D. Disposable Browser Audit Findings & Evidence

All browser findings below were measured directly on `next start` (`454371e`) at port `3419` with synthetic MongoDB data (`admin_audit_tmp`).

### 1. Viewport Coverage Matrix
| Viewport | Route | `scrollWidth / innerWidth` | Overflow? | Key Observations |
|---|---|---|---|---|
| `1920×1080` | `/admin` | `1920 / 1920` | No | `max-w-7xl` container centers cleanly; 240px fixed sidebar (`aside`). |
| `1440×900` | `/admin`, `/admin/writings`, `/admin/writings/[id]`, `/admin/tech-blog`, `/admin/projects`, `/admin/analytics`, `/admin/settings` | `1440 / 1440` | No | Consistent shell on `/admin*`, except `/admin/analytics` 500 error & `/admin/tech-blog` edit crash. |
| `1366×768` | `/admin` | `1366 / 1366` | No | Readable; Recent Content fits above/near fold. |
| `1024×768` | `/admin`, `/admin/writings` | `1024 / 1024` | No | `lg:` breakpoint activates 240px sidebar, leaving `784px` for main—filter bar wraps slightly. |
| `820×1180` | `/admin`, `/admin/writings` | `820 / 820` | No | Sidebar collapses to mobile top bar (`lg:hidden`). |
| `390×844` | `/admin`, `/admin/writings`, `/admin/writings/[id]`, `/admin/tech-blog`, `/admin/projects` | `390 / 390` | No | Mobile drawer opens/closes cleanly (`Esc` works). However, in `/admin/writings/[id]` (`06-studio-write-390.png`), the Tamil title `<input>` clips mid-glyph horizontally inside the input, and toolbar wraps to **3 rows**. |
| `360×800` | `/admin`, `/admin/writings` | `360 / 360` | No | Status cards (`grid-cols-3`) squeeze `PUBLISHED` & `ARCHIVED` tightly (`~98px` wide each). |
| `1440×900` | `/studio` | `1440 / 1440` | No | Calm, print-grade editorial layout (`360px` rail + dark canvas stage). |
| `390×844`, `360×800` | `/studio` | `390 / 390`, `360 / 360` | No* | **Visually broken (`12-poetry-studio-390x844.png`):** `w-[360px]` fixed rail consumes 360px of 390px, leaving a **30px sliver** for the preview stage (`"30×16..."` clipped) and wrapping header buttons! |

### 2. Visual Evidence Index (`docs/audit/ui-ux/`)
- **Entry & Auth:** [`01-login-1440.png`](./audit/ui-ux/01-login-1440.png), [`02-root-1440.png`](./audit/ui-ux/02-root-1440.png)
- **Dashboard (7 Viewports + Drawer + Dark Pref):** [`03-dashboard-1920x1080.png`](./audit/ui-ux/03-dashboard-1920x1080.png), [`03-dashboard-1440x900.png`](./audit/ui-ux/03-dashboard-1440x900.png), [`03-dashboard-1366x768.png`](./audit/ui-ux/03-dashboard-1366x768.png), [`03-dashboard-1024x768.png`](./audit/ui-ux/03-dashboard-1024x768.png), [`03-dashboard-820x1180.png`](./audit/ui-ux/03-dashboard-820x1180.png), [`03-dashboard-390x844.png`](./audit/ui-ux/03-dashboard-390x844.png), [`03-dashboard-390x844-drawer.png`](./audit/ui-ux/03-dashboard-390x844-drawer.png), [`03-dashboard-360x800.png`](./audit/ui-ux/03-dashboard-360x800.png), [`04-dashboard-dark-pref-1440.png`](./audit/ui-ux/04-dashboard-dark-pref-1440.png)
- **Writings Library:** [`05-writings-1440x900.png`](./audit/ui-ux/05-writings-1440x900.png), [`05-writings-1024x768.png`](./audit/ui-ux/05-writings-1024x768.png), [`05-writings-820x1180.png`](./audit/ui-ux/05-writings-820x1180.png), [`05-writings-390x844.png`](./audit/ui-ux/05-writings-390x844.png), [`05-writings-360x800.png`](./audit/ui-ux/05-writings-360x800.png)
- **Writing Studio & Legacy Conversion:** [`06-studio-write-1440.png`](./audit/ui-ux/06-studio-write-1440.png), [`06-studio-preview-1440.png`](./audit/ui-ux/06-studio-preview-1440.png), [`06-studio-seo-1440.png`](./audit/ui-ux/06-studio-seo-1440.png), [`06-studio-write-390.png`](./audit/ui-ux/06-studio-write-390.png), [`07-legacy-view-1440.png`](./audit/ui-ux/07-legacy-view-1440.png), [`07-legacy-review-1440.png`](./audit/ui-ux/07-legacy-review-1440.png)
- **Tech Blog, Projects, Analytics, Settings:** [`08-tech-blog-grid-1440.png`](./audit/ui-ux/08-tech-blog-grid-1440.png), [`08-tech-blog-list-1440.png`](./audit/ui-ux/08-tech-blog-list-1440.png), [`08-tech-blog-modal-1440.png`](./audit/ui-ux/08-tech-blog-modal-1440.png), [`09-projects-1440.png`](./audit/ui-ux/09-projects-1440.png), [`09-projects-modal-1440.png`](./audit/ui-ux/09-projects-modal-1440.png), [`10-analytics-1440.png`](./audit/ui-ux/10-analytics-1440.png), [`11-settings-1440.png`](./audit/ui-ux/11-settings-1440.png)
- **Poetry Studio:** [`12-poetry-studio-1440x900.png`](./audit/ui-ux/12-poetry-studio-1440x900.png), [`12-poetry-studio-390x844.png`](./audit/ui-ux/12-poetry-studio-390x844.png), [`12-poetry-studio-360x800.png`](./audit/ui-ux/12-poetry-studio-360x800.png)

### 3. Runtime & Accessibility Failures Observed in Browser
- **Console / Network / Page Errors (6 total):**
  1. `CSP img-src` blocked `https://www.ajithkumarr.com/opengraph-image.jpg` on `/admin/writings/[id]` (`Search & Sharing` Social Card shows broken image icon).
  2. `pageerror` on `/admin/tech-blog`: `Cannot read properties of undefined (reading 'medium')` when opening Edit -> full Next.js Error Boundary (`"This page couldn't load"`).
  3. `pageerror` on `/admin/projects`: `Cannot read properties of undefined (reading 'medium')` when opening Edit -> full Next.js Error Boundary.
  4. `HTTP 500` on `GET /api/analytics?range=30d` -> `/admin/analytics` displays error alert.
  5. Two resulting `console.error` entries on `/admin/analytics`.
- **`axe-core` WCAG 2.1 AA Violations:**
  - `/admin` (Dashboard): **8 serious `color-contrast` violations** (`text-gray-400` dates on white).
  - `/login`: **1 serious `color-contrast` violation** (`bg-blue-500` button with white text).
  - `/admin/tech-blog` & `/admin/projects`: **2 critical `button-name` violations** each (icon-only Delete buttons lack `aria-label`) + **1 serious `color-contrast` violation** each (`.bg-green-500` `published` badge).
  - `/studio`: **10 serious `color-contrast` violations** (`text-stone-400` labels/hints on `#FBFAF7`).

---

## E. UI/UX Scorecard

| Dimension | Rating | Supporting Evidence |
|---|---|---|
| **Visual Consistency** | **Poor (2/5)** | `dba696a` unified Dashboard/Library/Settings (`blue-600`, `rounded-xl`), while TechBlog/Projects use `gray-900` buttons, `bg-green-500` badges, and blue-indigo gradients; `/studio` uses warm stone/oxblood (`#7A2E2E`); `/login` and `/` look unstyled. |
| **Navigation & IA** | **Fair (2.5/5)** | `AdminShell.jsx` provides desktop sidebar + mobile drawer, but has no breadcrumbs, no global search/command palette, no quick switcher, no link to `/studio` or Books, and no Comment moderation entry. |
| **Dashboard** | **Fair (2.5/5)** | `DashboardStats.js` has real counts and a 8-item Recent Content feed, but TechBlog/Project recent items only link to `/admin/tech-blog` and `/admin/projects` (not the item!), lacks "Drafts in progress" or "Needs SEO/image attention" actionability, and shows 0 editorial velocity/context. |
| **Content Library** | **Fair (3/5)** | `Library.jsx` efficiently skips loading bodies (`view=library`), surfaces Drafts first, and detects duplicate titles. However, Tamil titles are destructively truncated (`truncate`), no sort control, no bulk actions, no delete action, 3 extra `limit=1` API calls on mount, and no configurable density. |
| **Writing Experience** | **Good core / Rough shell (3.5/5)** | `RichEditor.jsx` has strong ProseMirror/Tiptap foundations (slash menu, floating toolbar, `Poem` node, IME guard, `startTransition` burst safety, `autosave.js` state machine, 409 conflict diff dialog). Hurt by nested `<main>`, white-on-white hover bugs, missing `<h1>`, raw toolbar text (`1. List`, `" "`, `—`), no featured image / tags / series / delete UI, and buried Language selector. |
| **Forms & Interactions** | **Poor (2/5)** | `WritingStudio` splits metadata weirdly (Title/Category/Excerpt above tabs; Language/Slug/SEO at bottom of tab 3; Tags/Featured/Thumbnail missing). `TechBlogEditor`/`ProjectEditor` are huge 800-line modal forms with unlabelled inputs, comma-string onBlur arrays, `defaultValue` Select bugs, `window.confirm()`, and silent error swallowing. |
| **Theme Architecture** | **Broken (1/5)** | `tailwind.config.mjs` (`class`) vs `globals.css` (`[data-theme='dark']`), unused `next-themes`, unmounted `ThemeProvider`, hardcoded `bg-white`/`bg-gray-50` everywhere. Zero dark mode support and no switcher. |
| **Tamil Usability** | **Mixed (3/5)** | Excellent shared contract (`NFC` normalization, `Intl.Segmenter` word counting, Tamil-preserving slugs, IME `view.composing` guards, `Tiro Tamil` in `/studio`). Hurt by `Noto Sans Tamil` only in `/admin` (no `Tiro Tamil` / `Noto Serif Tamil` option for reading/writing), truncated Tamil titles in lists, single-line title input clipping on 390px mobile, and MongoDB `$text` index (`default_language: 'none'`) failing partial-word Tamil morphology searches. |
| **Mobile Experience** | **Fair / Broken in `/studio` (2.5/5)** | `AdminShell` drawer works cleanly without horizontal overflow at `390×844` and `360×800`, and `Library`/`Dashboard` stack acceptably. `WritingStudio` toolbar wraps into 3 dense rows and clips title text; `/studio` is completely unusable at `390×844` (`360px` fixed sidebar leaves `30px` for canvas). |
| **Accessibility** | **Below Target (2.5/5)** | `WritingStudio` & `Library` pass `axe-core` (and `useDialog` traps focus properly), **but** Dashboard (`text-gray-400`), Login (`bg-blue-500`), TechBlog/Projects (missing `aria-label` on delete buttons, `bg-green-500` badge, custom `Dialog` without focus trap or `role="dialog"`, custom `Select` without keyboard nav), and `/studio` (`text-stone-400`) fail WCAG 2.2 AA. Multiple pages lack `<h1>`, and `WritingStudio` nests `<main>` inside `<main>`. |
| **Performance** | **Mixed (3/5)** | `Library.jsx` uses lean Mongo projections (`view=library`), and `RichEditor` uses `dynamic(..., { ssr: false })` + `startTransition`. However, `providers.js` wraps every route in a blocking `<PersistGate>` full-screen spinner, `GET /api/tech-blog` and `GET /api/projects` return full document bodies on list queries, `Library.jsx` fires 4 sequential/parallel queries on load, and `ContentSection.js` fetches on every keystroke with no debounce. |

---

## F. Complete Markdown & Editor Inventory (Both Repositories)

### 1. `portfolio_admin` Inventory
| File Path | Module | Current Format | Authoring / Processing Mechanism | Tiptap Integration | Migration Requirement | Compatibility Risk |
|---|---|---|---|---|---|---|
| `src/app/admin/Dashboard/components/editors/RichEditor.jsx` | Writings | `tiptap` JSON (`v1`) | Self-hosted Tiptap v3.35 (`StarterKit`, `Poem`, `Image`, `Placeholder`, `CharacterCount`) + slash & floating menus | **Primary Tiptap host** | Refactor UI/toolbar/tokens & fix hover bugs (`hover:text-white`) | Low (well-tested against contract) |
| `src/lib/editor/extensions.js` | Writings | `tiptap` JSON | Defines `Poem` node + constrained `Blockquote`/`ListItem` matching `NODE_SPEC`/`MARK_SPEC` | **Core Tiptap schema** | Extend carefully if adding callouts/code-lang/figcaption | Must stay 1:1 with `CONTRACT.lock.json` |
| `src/lib/editor/md-import.js` | Legacy Writings | `markdown` -> `tiptap` | `mdast-util-from-markdown` + GFM strikethrough + verse break heuristic (`classifyParagraphBreaks`) | Outputs valid `tiptap` JSON | Keep for per-item & staged batch migration | Medium: HTML blocks flatten to text; nested headings inside quotes/lists flatten |
| `src/app/admin/writings/LegacyView.jsx` | Legacy Writings | `markdown` (read-only) | Side-by-side comparison + explicit `confirmConversion: true` | Previews via `docToTree` | Retain until 100% of legacy writings are migrated | Low (non-destructive; preserves `importedFrom.markdown`) |
| `src/app/admin/Dashboard/components/editors/TechBlogEditor.js` | **Tech Blog** | **Markdown (`String`)** | **Raw `<textarea>` + string-insertion toolbar + regex HTML preview (`dangerouslySetInnerHTML`)** | **None** | **High:** Migrate to shared `RichEditor` + `contentFormat` dual-support (`tiptap` + `markdown` fallback) | **High:** Technical posts rely on fenced code blocks with language tags (` ```js `), tables, links |
| `src/app/admin/Dashboard/components/editors/ProjectEditor.js` | **Projects** | **Markdown (`String`)** | **Raw `<textarea>` (`longDescription`) + duplicated regex HTML preview (`dangerouslySetInnerHTML`)** | **None** | **High:** Migrate `longDescription` to `RichEditor` (`contentFormat`) | Medium: 10,000-char limit in schema; short descriptions stay plain text |
| `src/app/admin/Dashboard/components/ContentGrid.js` | TechBlog / Projects | Markdown string | `getExcerpt()` uses naive regex (`/#+\s/`, `\*\*`) — **leaks backticks in UI** | None | Derive excerpt via shared `docToPlainText` / `markdownToPlainText` | Low |
| `src/models/writings.model.js` | Writings DB | `markdown` or `tiptap` | Dual schema (`body` derived for `tiptap`, `content` JSON validated via `pre('validate')` & query hooks) | Full | Keep dual compatibility during legacy migration | Critical security invariant (`guardStructuredUpdate`) |
| `src/models/techblog.model.js` | Tech Blog DB | `content: String` | Plain regex HTML strip for `wordCount` & `excerpt`; **no `contentFormat` or `content` JSON** | None | Add `contentFormat`, `contentSchemaVersion`, `content` JSON, `version`, `slugHistory` | Medium (requires syncing model parity with `portfolio`) |
| `src/models/project.model.js` | Projects DB | `longDescription: String` | Plain string `maxlength: 10000` | None | Add `contentFormat`, `content` JSON (or structured sections), `version`, `slugHistory` | Medium |
| `src/models/book.model.js` | Books DB | `description: String`, `poems[].content: String` | Plain/Markdown strings; no UI | None | Add Books admin UI; evaluate Tiptap `Poem` or structured poem array for `poems[]` | Medium |
| `src/lib/content-contract/text.js` | Shared Contract | Markdown helpers | `markdownToPlainText`, `extractHeadings`, `extractImages`, `analyzeBody` | Coexists with `document.js` | Keep while any legacy Markdown records remain | Must stay locked in `CONTRACT.lock.json` |
| `src/lib/writing-service.js` | Writings API | `markdown` / `tiptap` | Rejects `tiptap -> markdown` downgrade; requires `confirmConversion: true` | Full | Replicate pattern for TechBlog & Project services | High |
| `src/app/studio/PoemCanvas.jsx` | Poetry Studio | Plain text | Splits stanzas on `\n\n`, preserves line breaks | Independent canvas | Allow "Open in Poetry Studio" handoff from Tiptap `poem` blocks | Low |

*(Note: `MarkdownEditor.jsx` and `MarkdownRenderer.jsx` were already deleted in `dba696a`, enforced by `tests/security/legacy-editor-retired.test.mjs`.)*

### 2. `ajith2401/portfolio` (Public Repo) Inventory
| File Path | Role | Format Supported | Notes |
|---|---|---|---|
| `src/lib/render/WritingContent.jsx` | Public Writing Renderer | `tiptap` (`StructuredContent`) & `markdown` (`MarkdownContent`) | Safe React-only rendering; no `dangerouslySetInnerHTML`. |
| `src/lib/render/structured.jsx` | Tiptap JSON -> JSX | `tiptap` v1 | Supports `paragraph`, `heading`, `blockquote`, `bulletList`, `orderedList`, `listItem`, `horizontalRule`, `codeBlock`, `image`, `poem`. |
| `src/components/MarkdownRenderer.js` & `src/lib/render/markdown.jsx` | TechBlog, Project, Book Renderer | `markdown` | Currently used by `TechBlogPostClient.jsx`, `ProjectDetailClient.js`, and `BookDetailClient.jsx`. **Must be upgraded to support `StructuredContent` (`tiptap`) alongside `MarkdownContent` before switching TechBlog/Projects/Books in Admin.** |
| `src/components/ui/form/WritingForm.js` & `ContentForm.js` | Legacy orphaned forms | `markdown` | Dead client forms inside the public repo targeting `/api/writings` and `/api/tech-blog`. Should be audited/removed in `portfolio`. |

---

## G. Functional Workflow Audit (UI → State → API → Validation → Model → Feedback)

### 1. Authentication & Session Entry
- **Works:** `POST /api/login` rate-limits (`5 / 15m`), checks bcrypt with timing-equalized dummy hash, signs 1h HS256 JWT in `httpOnly`, `sameSite: lax` cookie; `src/proxy.js` protects `/admin/*`, `/create-writing/*`, `/studio/*`.
- **Broken / Missing:**
  - `/` (`src/app/page.js`) is unprotected and renders dummy text instead of redirecting to `/admin` (or `/login`).
  - `/login` uses `router.push('/admin')` without `router.refresh()`, has no loading state, no password toggle, no `?next=` redirect preservation after 1h JWT expiry, and `console.log`s navigation.
  - **1-hour JWT expiration trap:** `WritingStudio` autosave gets `401` after 1h; `autosave.js` classifies `401` as `'auth'`, which falls into generic `"Save failed: retrying"` (`attempts < 5`) instead of prompting re-authentication without losing unsaved local state!

### 2. Dashboard (`/admin`)
- **Works:** `GET /api/stats` aggregates counts for Writings, TechBlog, Projects, and fetches 8 most recently updated items with projections (`title status updatedAt`).
- **Broken / Missing:**
  - Recent TechBlog and Project rows link to `/admin/tech-blog` and `/admin/projects` rather than opening the specific item (`/admin/tech-blog?edit=<id>` or `/admin/tech-blog/<id>`).
  - `DashboardStats.js` only renders `published` and `draft` counts on cards—`archived` items are included in `total` but invisible in the breakdown (e.g., 25 total = 15 published + 6 draft, leaving 4 archived unexplained!).
  - Missing Book stats, pending Comment counts, and editorial triage (drafts needing finish, legacy items awaiting conversion, SEO warnings).

### 3. Literary Writings (`/admin/writings` & `/admin/writings/[id]`)
- **Works:**
  - `GET /api/writings?view=library` sorts drafts first, projects out bodies, and paginates (`limit=20`).
  - `WritingStudio` creates draft on autosave via `POST /api/writings`, updates URL via `history.replaceState` without remounting `RichEditor`, compares `version` (`409 Conflict` / `428`), opens `ConflictDialog` with field diff, validates SEO (`checkSeo`), and calls `notifyPortfolio` on publish/unpublish/slug change.
  - `LegacyView` safely keeps Markdown read-only until explicit comparison + checkbox confirmation (`confirmConversion: true`), preserving `importedFrom.markdown`.
- **Broken / Missing:**
  - **No Delete Writing UI** anywhere (`DELETE /api/writings/[id]` exists and works, with Cloudinary cleanup and comment cascade, but has zero UI trigger).
  - **No Featured Image uploader** in `WritingStudio` (`form.images` exists in `BLANK_FORM` and `SearchSharingPanel` references `form.images?.large`, yet no upload control is rendered; `POST /api/delete-image` is also orphaned).
  - **No Tags, Featured, or Trending controls** in `WritingStudio` (all exist in `WritingSchema` and `buildWritingChanges`).
  - **CSP blocks default OG preview** in `SearchSharingPanel` (`https://www.ajithkumarr.com/opengraph-image.jpg`).
  - **White-on-white hover bugs:** `WritingStudio.jsx:693` (`hover:text-gray-200` on unselected tabs) and `RichEditor.jsx:775` (`hover:text-white` on outline heading buttons).
  - **Nested `<main>` & missing `<h1>`:** `WritingStudio` wraps its body in a second `<main>` inside `AdminShell`'s `<main id="admin-main">` and has no `<h1>`.
  - **Duplicate status count requests:** `Library.jsx` makes 3 extra `GET /api/writings?status=...&limit=1` calls on every load even though `/api/stats` already computes them.

### 4. Tech Blog (`/admin/tech-blog`) & Projects (`/admin/projects`)
- **Works:** Filtering, grid/list toggle (persisted in Redux), pagination UI (`Pagination.js`).
- **Broken / Critical:**
  - **Edit crashes on records missing `images`:** `TechBlogEditor.js:510` and `ProjectEditor.js:469` access `formData.images.medium` without optional chaining (`?.`).
  - **Create Tech Blog fails 400 (`metaDescription` required):** `TechBlogEditor` omits `metaDescription`, and `POST /api/tech-blog` does not auto-generate it.
  - **Silent mutation failures:** `ContentSection.js` awaits RTK Query mutations (`addItem`, `updateItem`, `deleteItem`) without `.unwrap()`, so HTTP 400/401/403/500 responses are treated as successes, closing the editor modal! Furthermore, `alert` state in `ContentSection.js` is never rendered in JSX.
  - **Stale Redux Draft Collision:** `ContentSection.js` reads `content={selectedItem || formDrafts}`, yet `saveFormDraft` is never dispatched by editors—and `Select` uses `defaultValue` instead of `value`, so state desyncs.
  - **Category list mismatch:** `constants.js` lists 6 TechBlog categories vs. 12 in `TechBlogSchema`, and 6 Project categories vs. 16 in `ProjectSchema`.
  - **Data-loss hazard in `PUT /api/projects/[id]`:** Deletes old Cloudinary images *before* uploading the new image or updating the MongoDB document.
  - **Broken public sync:** Neither `TechBlog` nor `Project` calls `notifyPortfolio` on publish/edit/delete, and both mutate `slug` automatically whenever `title` changes.
  - **500 on invalid ObjectId:** `GET/PUT/DELETE /api/tech-blog/[id]` and `/api/projects/[id]` omit `mongoose.isValidObjectId(id)` validation.

### 5. Analytics (`/admin/analytics`)
- **Completely Broken:**
  - `GET /api/analytics` returns **HTTP 500** when any `Analytics` doc exists (`item.pageViews.reduce` on a Mongoose `Map`).
  - Ignores `?range=7d|30d|90d` (hardcodes 30 days).
  - Returns `bounceRate: 42` and `avgSessionDuration: '2m 45s'` hardcoded constants.
  - Response keys (`pageViewsData`, `contentCreation`, `ratings.*.count`) mismatch `AnalyticsDashboard.js` (`dailyData`, `contentStats`, flat number arrays).

### 6. Books, Comments, Subscribers & Poetry Studio
- **Books:** Full secure admin API (`/api/books`, `/api/books/[id]`) + `BookSchema` + `notifyPortfolio({ section: 'book' })`, **0 UI pages**.
- **Comments & Ratings:** Public comments save as `pending` (`CommentSchema`), **0 moderation UI or approval/rejection API**.
- **Poetry Studio (`/studio`):** Works well on desktop for PNG/JPG export, but has no integration with `Writings` (cannot pick an existing poem from library or attach exported image back to a writing) and is broken on mobile.

---

## H. Code & Architecture Assessment

1. **Duplicate State Management & Blocking Hydration:** `src/app/providers.js` wraps the entire app in Redux + `PersistGate` (showing a full-screen white spinner on mount) solely for `ContentSection` (`TechBlog`/`Projects`), while `Writings` uses local React `useReducer` + `fetch`, `/studio` uses custom hooks + `localStorage`, and dead Zustand stores (`customStoreForm.js`, `seWritingStore.js`, `seWritingStore.js.js`) linger in `src/store/`.
2. **Oversized Monolithic Components:** `RichEditor.jsx` (885 lines), `ProjectEditor.js` (877 lines), `TechBlogEditor.js` (784 lines), `WritingStudio.jsx` (770 lines), `ContentSection.js` (458 lines), `SearchSharingPanel.jsx` (428 lines).
3. **Duplicated Logic:**
   - `TechBlogEditor.js` and `ProjectEditor.js` duplicate `PreviewContent`, `fixBrokenImageMarkdown`, `insertMarkdown`, `insertImageToContent`, and toolbar JSX (~350 lines duplicated).
   - `SingleImageUpload` is duplicated inside `TechBlogEditor.js` instead of using `src/components/ui/SingleImageUpload.jsx`.
   - `src/components/ui/dialog.jsx` lacks focus-trapping while `src/lib/editor/use-dialog.js` implements an accessible focus trap separately.
4. **Styling & Token Conflicts:** `globals.css` mixes legacy neuromorphic CSS (`.glass-input`, `.glass-container`, `--vector-light`, `--shadow-outer`, `[data-theme='dark']`), Poetry Studio slider styles (`.poetry-range`), and `.rich-editor-content` / `.published-body` rules with hardcoded light-only hex values (`#f3f4f6`, `#1d4ed8`, `#d1d5db`).
5. **Security Positives to Preserve Unchanged:**
   - `src/lib/auth.js` (`getJwtSecretBytes` fail-closed in prod, `validateOrigin` CSRF check, `httpOnly` cookie).
   - `src/lib/writing-service.js` (`buildWritingChanges`, field whitelisting, `428`/`409` optimistic concurrency, `planTransition`, `planSlugChange`).
   - `src/lib/image-cleanup.js` & `src/lib/image-ownership.js` (ownership + shared-asset protection before Cloudinary destroy).
   - `src/app/api/upload-image/route.js` (MIME + magic-byte validation + 5 MB cap + rate limit).
   - `src/lib/sanitize.js` (`DOMPurify`) and `src/lib/editor/doc-render.js` (allowlisted AST rendering).
6. **Security / Reliability Gaps to Fix:**
   - Protect `/` or redirect cleanly; add `isValidObjectId` checks on `TechBlog`, `Project`, and `Comments` `[id]` routes.
   - Fix `Project` `PUT` image deletion ordering (delete old assets *after* DB save succeeds, matching `Writing` `PUT`).
   - Replace in-memory `RateLimiter` (`src/lib/rateLimit.js`) awareness for serverless Vercel multi-instance deployments (or document shared store strategy as `portfolio` already has `sharedRateLimit.js`).
   - Remove `unsafe-eval` from production CSP if not needed by build, and add `https://www.ajithkumarr.com` (or local proxy/data) for preview assets.
7. **Dependencies (`package.json`):**
   - `@tiptap/*` `3.35.0`, `next` `16.4.6`, `react` `19.3.1`, `lucide-react` `0.460.0`, `next-themes` `0.4.3`, `@radix-ui/react-dialog` `1.1.6`, `@radix-ui/react-select` `2.1.6`, `recharts` `2.15.3`.
   - Unused / redundant dependencies: `bcrypt` *and* `bcryptjs` (both installed!), `jsonwebtoken` *and* `jose`, `shadcn-ui` CLI in devDeps, `react-color` (used only by dead code?), `zustand` + `@reduxjs/toolkit` + `redux-persist`. Existing packages (`next-themes`, `@radix-ui/react-dialog`, `@radix-ui/react-select`, `@tiptap/*`, `lucide-react`) are already sufficient to build the future design system cleanly without adding bloated libraries!

---

## I. Proposed Future Design System

### 1. Aesthetic Direction: "Warm Editorial Studio"
Blend the precision and keyboard-first calm of modern linear tools with the literary warmth already established in `/studio` (`#F4F1EA` / `#7A2E2E`):
- **Light Theme (Default Editorial Paper):** Warm alabaster canvas (`--bg-canvas: #FAF9F6`), crisp white elevated editor surface (`--bg-surface: #FFFFFF`), subtle stone surface (`--bg-subtle: #F3F1EC`), hairline borders (`--border-subtle: #E6E2DA`), deep charcoal ink (`--text-primary: #1A1917`), muted warm slate (`--text-secondary: #5C5852`, ≥ 6.5:1 contrast), literary oxblood/crimson accent (`--accent-primary: #7A2E2E`) or refined cobalt (`--accent-action: #1E40AF`) for primary CTAs.
- **Dark Theme (Midnight Ink — Deliberate Palette, Not Inverted):** Deep warm obsidian (`--bg-canvas: #121210`), elevated slate-charcoal (`--bg-surface: #1A1A17`), subtle card surface (`--bg-subtle: #23221F`), hairline border (`--border-subtle: #2F2D28`), warm off-white ink (`--text-primary: #F2EFE9`), readable muted stone (`--text-secondary: #A8A298`, ≥ 4.8:1 contrast), warm terracotta/amber-gold highlights (`--accent-primary: #D97757`).
- **Theme Engine:** Use `next-themes` (`attribute="class"`, `defaultTheme="system"`, `enableSystem`, `disableTransitionOnChange`) synced with Tailwind `darkMode: 'class'` and semantic CSS variables (`bg-canvas`, `bg-surface`, `text-ink`, `border-hairline`) so zero route-specific color overrides exist and FOUC is eliminated. Expose Light / Dark / System switcher in the global top utility bar *and* Settings.

### 2. Typography & Tamil Support
- **UI Sans:** `Inter` (`--font-inter`) + `Noto Sans Tamil` (`--font-noto-tamil`) for navigation, tables, badges, and buttons.
- **Literary / Editorial Canvas & Titles:** Load `Tiro Tamil` (`--font-tiro-tamil`) and `Noto Serif Tamil` (`--font-noto-serif-tamil`) alongside `Playfair Display` (`--font-playfair`) in the shared studio scope so Tamil poems, short stories, and previews render with authentic book-quality Tamil optical modulation (optional reader font toggle: Sans vs. Literary Serif).
- **Mono:** `Geist Mono` (`--font-geist-mono`) for slugs, code blocks, shortcuts, and tabular numbers (`tabular-nums`).
- **Tamil Editorial Rules:** Never use `truncate` on Tamil titles in primary library cards/rows (allow up to 2–3 lines with `line-clamp-2` or full wrap); use `line-height: 1.85–2.0` for Tamil poem stanzas and `1.75` for Tamil prose; auto-wrap long titles in `<textarea>`-backed title inputs so mobile titles never clip mid-glyph.

### 3. Standardized Tokens & Component Conventions
- **Radii:** `--radius-sm: 6px` (inputs/badges), `--radius-md: 10px` (cards/menus), `--radius-lg: 14px` (dialogs/drawers).
- **Buttons:** Semantic variants (`primary`, `secondary`, `ghost`, `danger`, `outline`) with `min-h-[36px]` desktop / `min-h-[44px]` touch targets on mobile, mandatory `aria-label` on icon buttons.
- **Dialogs & Selects:** Replace hand-rolled `dialog.jsx` and `select.jsx` with accessible `@radix-ui/react-dialog` and `@radix-ui/react-select` (already in `package.json`!) wrapped in semantic design-system tokens.
- **Notifications (Toasts):** Add one lightweight, `aria-live="polite"` toast region in `AdminShell` replacing `window.alert()`, `window.confirm()`, and silent failures.
- **Responsive Breakpoints:** Mobile-first (`360px+`), tablet (`768px` / `1024px`), desktop (`1280px+` collapsible sidebar `240px` <-> `64px` icon rail).

---

## J. Information Architecture & Screen-by-Screen Redesign Specification

### Evaluated Information Architecture (Consolidated, Not Bloated)
Evaluate the 10 proposed areas carefully to avoid sidebar bloat:
1. **Overview** (`/admin`) — Primary workspace: resume recent drafts, triage pending items, quick actions.
2. **Writings** (`/admin/writings`) — Unified literary library (Poems, Short Stories, Articles, Letters, Essays, Philosophy, Politics, Cinema, Jokes) with saved filter views (All, Drafts, Needs Attention/Legacy, Published, Archived).
3. **Writing Studio** (`/admin/writings/[id]`, `/admin/writings/new`) — Full-bleed distraction-free studio (hides or auto-collapses main sidebar on focus). *Not* a separate sidebar link—entered from Overview/Library/Quick Create (`⌘K` or `+ New`).
4. **Books** (`/admin/books`) — Standalone module (backed by existing `/api/books`) with chapter/poem linking.
5. **Tech Blog** (`/admin/tech-blog`) — Dedicated technical writing workspace using the shared `RichEditor` (with language-tagged code blocks).
6. **Projects** (`/admin/projects`) — Portfolio project case-study manager using the shared `RichEditor`.
7. **Poetry Card Studio** (`/studio` or `/admin/poetry-studio`) — Integrated into shell navigation (with mobile-responsive drawer/tabs) + deep-link `"Create Poem Card"` from any Writing!
8. **Moderation / Community** (`/admin/comments` or embedded tab) — Pending comments/ratings queue + Subscriber count.
9. **Analytics** (`/admin/analytics`) — Fixed, genuine traffic/popular-content/ratings view (no fake metrics).
10. **Settings** (`/admin/settings`) — Appearance (Light/Dark/System), Editor defaults (default Tamil font, autosave), Account & Revalidation health.

*Recommendation on "Collections", "Media Library", and "SEO":*
- **Collections (Categories/Tags/Series):** Do **not** build a heavy standalone CRUD module yet; embed tag autocomplete, category pills, and series/book selector directly in the Studio metadata drawer and Library filters.
- **Media Library:** Start with an inline **Featured Image + Recent Uploads** picker inside the unified `ImageDialog` / Studio sidebar (listing Cloudinary assets already attached across Writings/Projects/TechBlog for safe reuse!), before considering a standalone Cloudinary browser.
- **SEO & Discoverability:** Keep inside the Writing/Blog/Project Studio's **"Search & Sharing"** inspector drawer/tab, plus surface a `"Needs SEO / Missing Alt"` filter chip on the Overview & Library.

### Screen-by-Screen Redesign Summary
1. **`/` & `/login`:** `/` server-redirects authenticated users to `/admin` and unauthenticated users to `/login`. `/login` gets centered Editorial card, proper `<label>`s, password reveal toggle, loading spinner, inline error alert, and theme support.
2. **Global `AdminShell`:** Collapsible sidebar (`240px` / `64px`), mobile slide-over drawer, sticky top utility bar with breadcrumbs, `⌘K` Command Palette trigger (quick jump to any writing/blog/project/book or action), Theme Switcher (`Light / Dark / System`), and `+ Create` menu.
3. **Overview (`/admin`):** Replace static 3-card row with: (a) **"Continue Writing"** spotlight card for the most recent draft; (b) **Editorial Triage** (Drafts count, Legacy Markdown remaining count, Pending Comments count, Missing Alt/SEO items); (c) **Content Totals** (Writings, Tech Blog, Projects, Books with Draft/Published/Archived breakdown); (d) **Recent Activity** linking directly to each specific item's editor.
4. **Writings Library (`/admin/writings`):**
   - Single `/api/writings?view=library` + `/api/stats` call (eliminate 3 redundant count calls).
   - Multi-line wrapping Tamil titles (`line-clamp-2`, no single-line cutoffs), clear `Draft / Published / Archived` badges, gentle `"Markdown (Read-only)"` tag instead of alarming `"Legacy"` jargon, sort dropdown (`Recently edited`, `Newest`, `Oldest`, `Title`, `Word count`), density toggle (Compact table vs. Editorial list), and row hover/menu actions (`Open`, `Publish/Unpublish`, `Archive`, `Create Poem Card`, `Delete` with accessible confirmation dialog).
5. **Writing Studio (`/admin/writings/[id]`):**
   - Remove nested `<main>`; integrate with `AdminShell` (auto-collapse sidebar or clean studio header with `← Library`, document breadcrumb as `<h1>` or visible title `<textarea>` auto-growing for Tamil titles).
   - Place **Language (`Tamil | English`)** and **Category** together right under the title.
   - Move secondary metadata (**Featured Image**, **Tags**, **Featured/Trending**, **Excerpt**, **Book/Series ref**, **Search & Sharing**) into a collapsible right **Inspector Drawer** (side-by-side on `≥1280px`, slide-over/tab on smaller screens) so writing + SEO live side-by-side without context switching.
   - Fix `RichEditor` toolbar: crisp `lucide-react` icons with tooltips + keyboard shortcut hints, clean mobile horizontal scroll/compact bar, fix `hover:text-white` outline bug, add Tiro Tamil / Sans font toggle for Tamil poetry & prose comfort.
6. **Tech Blog & Projects (`/admin/tech-blog`, `/admin/projects`, plus `/admin/tech-blog/[id]`):**
   - Move editing out of cramped `<Dialog>` modals into dedicated full-page studios (`/admin/tech-blog/[id]` and `/admin/projects/[id]`) reusing the same `RichEditor`, autosave, slug history, SEO inspector, and `notifyPortfolio` pipeline!
   - Fix `images?.medium` crash immediately, wire `.unwrap()` + toast errors, sync full category enums, remove raw Markdown excerpt leaks.
7. **Analytics (`/admin/analytics`):** Fix `Map` iteration bug in `/api/analytics`, align JSON schema with frontend, wire `7d / 30d / 90d` range filter, remove hardcoded fake `bounceRate: 42` / `avgSessionDuration`, theme Recharts axes/tooltips for light & dark mode.
8. **Poetry Studio (`/studio`):** Add `"← Back to Admin"` link in header; on `< 1024px` viewports, switch from `flex-row` (`w-[360px]`) to a responsive split (`Preview stage` top 45vh + `Controls` bottom scrollable sheet or `Edit | Style | Preview` tabs) and fix `text-stone-400` contrast to `text-stone-600`.

---

## K. Proposed Implementation Roadmap

| Stage | Scope | Repository | Key Files / Modules | Complexity | Dependencies | Primary Risks | Acceptance & Verification |
|---|---|---|---|---|---|---|---|
| **1. Design-System Foundation** | CSS variables (`light`/`dark`), Tailwind tokens, `next-themes`, Radix `Dialog`/`Select`/`Tabs`/`Toast`, remove dead stores/UI, fix `tsconfig`/`check-types` if desired | `portfolio_admin` | `globals.css`, `tailwind.config.mjs`, `providers.js`, `src/components/ui/*` | Medium | None | Breaking existing `tests/e2e` selectors (`role="dialog"`, `role="tab"`) | Zero `axe` contrast violations; theme persists across reload with zero FOUC; `npm test` + existing e2e pass. |
| **2. Global Navigation & Auth Polish** | Unified `AdminShell` (collapsible sidebar, breadcrumbs, Theme Switcher, `⌘K` Command Palette), `/` redirect, accessible `/login`, `401` session-expiry modal in editor | `portfolio_admin` | `AdminShell.jsx`, `src/app/page.js`, `src/app/login/page.js`, `src/proxy.js` | Medium | Stage 1 | Losing unsaved editor state on 1h JWT expiry | Keyboard-only navigation across all nav items; Playwright checks at all 7 viewports. |
| **3. Hotfixes & Functional Stabilization** | Fix `TechBlogEditor`/`ProjectEditor` `images?.medium` crash, `metaDescription` validation, `.unwrap()` error handling, `analytics` Map 500 + schema alignment, CSP `img-src` for OG preview, `Project` image deletion order | `portfolio_admin` | `TechBlogEditor.js`, `ProjectEditor.js`, `ContentSection.js`, `api/analytics/route.js`, `next.config.mjs`, `api/projects/[id]/route.js` | Low–Med | None (can ship immediately) | Regression in existing API tests | TechBlog/Project CRUD succeeds or surfaces real error; `/admin/analytics` returns 200; zero CSP console errors. |
| **4. Dashboard Redesign** | Editorial Overview ("Continue Writing", Triage counts, Draft/Published/Archived breakdown, direct item links) | `portfolio_admin` | `Dashboard/index.js`, `DashboardStats.js`, `api/stats/route.js` | Low–Med | Stages 1, 2 | Slow `/api/stats` aggregation at 10k+ docs | `/api/stats` uses indexed projections (`<150ms`); every card/row links to real edit target. |
| **5. Writing Library Redesign** | Sort controls, density toggle, multi-line Tamil titles, Delete action + confirm dialog, eliminate 3 redundant count fetches, improved Tamil search (regex fallback or Atlas/normalized search) | `portfolio_admin` | `Library.jsx`, `api/writings/route.js` | Medium | Stages 1, 2 | Mongo `$text` vs Tamil substring expectations | Library renders 20 items cleanly at 360px–1920px with full Tamil titles readable; Delete removes item & updates counts. |
| **6. Rich-Text Editorial Studio & Tamil Polish** | Fix nested `<main>` & missing `<h1>`, inspector drawer, Language next to Category, Tags/Featured/Thumbnail controls, `Tiro Tamil` font option, auto-growing Tamil title input, `RichEditor` icon toolbar + mobile toolbar | `portfolio_admin` | `WritingStudio.jsx`, `RichEditor.jsx`, `SearchSharingPanel.jsx`, `PreviewPane.jsx` | High | Stages 1, 2 | Breaking `tests/e2e` specs `01`–`04` | All 30 existing e2e specs still pass; `axe-core` 0 violations; 1h token expiry preserves local draft. |
| **7. Replace Markdown in Tech Blog, Projects & Books** | Extend `content-contract` or `TechBlog`/`Project`/`Book` schemas for `contentFormat: 'tiptap'`, build full-page studios using `RichEditor`, add `slugHistory` & `notifyPortfolio`, update `portfolio` renderers (`TechBlogPostClient`, `ProjectDetailClient`, `BookDetailClient`) | `portfolio_admin` + `portfolio` | `techblog.model.js`, `project.model.js`, `book.model.js`, `api/tech-blog/*`, `api/projects/*`, `portfolio` renderers | High | Stage 6, `model-parity` & `CONTRACT.lock.json` sync | Breaking live public site rendering for existing Markdown TechBlogs/Projects | Dual rendering (`tiptap` + `markdown` fallback) verified via cross-app integration suite (`tests/e2e/run-integration.sh`). |
| **8. Legacy Markdown Migration Workflow** | Run `scripts/audit-content-compat.mjs` read-only on production snapshot; build admin Migration Queue filter + guided batch/per-item review UI preserving `importedFrom.markdown` | `portfolio_admin` | `LegacyView.jsx`, `md-import.js`, `scripts/audit-content-compat.mjs` | Medium | Stage 5, 6 | Silent line-break corruption in Tamil poems during bulk import | Zero silent conversions; 100% original Markdown backed up in `importedFrom.markdown`. |
| **9. Books, Comment Moderation & Poetry Studio Integration** | Add `/admin/books` UI, `/admin/comments` moderation queue (`approve`/`reject`), make `/studio` responsive on mobile and link `"Create Poem Card"` from `WritingStudio` | `portfolio_admin` | `src/app/admin/books/*`, `src/app/admin/comments/*`, `src/app/studio/*` | Medium | Stages 1, 2, 6 | Mobile canvas scaling in `PoemCanvas` | Books CRUD + public revalidation works; `/studio` passes 360px–1920px visual checks. |
| **10. Accessibility, Performance & Regression Hardening** | Remove blocking `PersistGate` & Redux once `ContentSection` migrates to lean fetch; add `aria-live` announcements, `prefers-reduced-motion`, full 7-viewport Playwright + `axe-core` suite covering *all* admin routes | `portfolio_admin` | `providers.js`, `src/store/*`, `tests/e2e/specs/*` | Medium | Stages 1–9 | Bundle size growth if `Tiro Tamil` loads globally | Keep `/studio` fonts scoped or lazy; 0 `axe-core` WCAG 2.2 AA violations across all routes & viewports; `<=0` horizontal overflow everywhere. |

---

## L. Final Recommendations — Keep, Redesign, Replace, Remove, Migrate

- **Retain & Protect (Do Not Break):** `src/lib/content-contract/*` (locked shared contract), `src/lib/writing-service.js` (`428`/`409` concurrency, `planTransition`, `planSlugChange`), `src/lib/image-ownership.js` & `image-cleanup.js`, `src/lib/auth.js` & `src/proxy.js`, `src/lib/editor/extensions.js` (`Poem` node), `src/lib/editor/doc-render.js`, and `tests/security/*` + `tests/e2e/specs/*`.
- **Redesign:** `AdminShell` (tokens + theme toggle + `⌘K` + collapsible rail), `DashboardStats` (editorial triage + direct links), `Library` (Tamil-friendly multi-line rows, sort, delete), `WritingStudio` (single `<main>`, inspector drawer, accessible Language/Tags/Featured Image), `AnalyticsDashboard` (honest metrics), `/login`, and `/studio` mobile layout.
- **Replace:**
  - `TechBlogEditor.js` & `ProjectEditor.js` raw Markdown `<textarea>` + regex previewer -> unified `RichEditor` (Tiptap).
  - Hand-rolled `src/components/ui/dialog.jsx`, `select.jsx`, `tabs.jsx` -> `@radix-ui/react-*` primitives.
  - `Redux` + `redux-persist` `<PersistGate>` -> lightweight client fetch / SWR / React state matching `Library` & `WritingStudio`.
  - Unmounted `themeProvider.js` -> `next-themes` (`class` strategy + system preference).
- **Remove (Dead Code):** `src/store/customStoreForm.js`, `src/store/seWritingStore.js`, `src/store/seWritingStore.js.js`, `src/components/ui/card/WritingGrid.js`, `src/components/button.js`, `src/components/layout/BackgroundVectors.js`, `src/components/ui/DecorativeLine.js`, `src/app/admin/Dashboard/lib/api.js`, `src/app/admin/Dashboard/lib/utils.js`, `CategorySelect.js`, `StatusSelect.js`, inline duplicate `SingleImageUpload` in `TechBlogEditor.js`, unused `bcrypt` (keep `bcryptjs`) and `jsonwebtoken` (keep `jose`).
- **Migrate Safely (Non-Destructive):** Legacy Markdown `Writings`, `TechBlog`, `Project`, and `Book` records—keep `contentFormat: 'markdown'` rendering intact on `portfolio` while moving each record through verified `tiptap` conversion with `importedFrom.markdown` backups.

---

### Recommended Immediate Execution Sequence
1. **Deploy / Reconcile `main` (`454371e`)** and run **Stage 3 Hotfixes** first (`images?.medium` crash, `metaDescription` validation, `.unwrap()` error handling, `api/analytics` `Map` fix, CSP `img-src`).
2. **Build Stage 1 & 2** (Unified Design Tokens + `next-themes` Light/Dark/System + Radix UI primitives + `AdminShell` + `/` redirect + `/login` overhaul).
3. **Execute Stages 4, 5, 6** (Overview + Library + Writing Studio editorial polish & Tamil typography).
4. **Execute Stages 7 & 8** (Sync `portfolio` + `portfolio_admin` contract for TechBlog/Projects/Books, replace remaining Markdown editors with Tiptap, and roll out guided legacy migration).
5. **Finish with Stages 9 & 10** (Books UI, Comment Moderation, responsive Poetry Studio integration, remove Redux/`PersistGate`, run full 7-viewport + `axe-core` regression suite).
