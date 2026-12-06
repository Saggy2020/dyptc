# KAAM-SETU Quality Hardening Audit (`AUDIT.md`)

**Date:** 2026-12-06  
**Target Live App:** https://dyptc.vercel.app/ (`d:\DYPTC`)  
**Baseline Evaluator Scorecard:** Code Quality `86` · Security `95` · Efficiency `100` · Testing `78` · Accessibility `96` · Problem Statement Alignment `94` · Overall `91.92/100`

---

## 1. Verified Baseline Measurements (Phase 0)

Every metric below comes directly from commands executed in `d:\DYPTC` prior to making hardening edits:

| Check | Command Run | Baseline Result |
| --- | --- | --- |
| **Lint** | `npm run lint` (`next lint`) | **0 errors, 0 warnings** (baseline ESLint config only includes `next/core-web-vitals` + `next/typescript`) |
| **TypeScript (Current)** | `npx tsc --noEmit` | **0 errors** (without `noUncheckedIndexedAccess`) |
| **TypeScript (Strict Indexed)** | `npx tsc --noEmit --noUncheckedIndexedAccess` | **127 errors** (`TS18048`, `TS2532`, `TS2322`, `TS2339`, `TS2345`) |
| **Unit Tests** | `npm test` (`vitest run`) | **2 files, 13 tests passed** (`tests/unit/bharosa-and-utils.test.ts`, `tests/unit/matching-and-ai.test.ts`), duration `561ms` |
| **Coverage** | `npx vitest run --coverage` | **Failed / Not configured** (`MISSING DEPENDENCY Cannot find dependency '@vitest/coverage-v8'`, no coverage thresholds) |
| **E2E Tests** | `node node_modules/@playwright/test/cli.js test --reporter=list` | **0/1 passed (1 failed, 45.1s timeout)** at `tests/e2e/kaamsetu.spec.ts:16` (`getByLabel(/Full Name/i)` timed out due to `LanguageSwitcher` async refresh race leaving UI in Hindi) |
| **Axe Accessibility Scan** | `@axe-core/playwright` check | **Not installed / 0 automated checks** |
| **Production Build** | `npm run build` (`next build`, Next.js `15.5.29`) | **Compiled cleanly (`59/59` static optimization steps)**, **69 total routes** (`27` app routes + `42` API routes) |
| **Bundle / Chunk Baseline** | `next build` + `.next/static/chunks` measure | Shared JS: **`103 kB`**; Largest routes: `/worker/[workerId]` (**`309 kB`** First Load JS), `/work-history` (**`255 kB`**), `/discover` (**`170 kB`**), `/portfolio` (**`166 kB`**); Total chunks on disk: **`112` files / `2,920,298` bytes (~2.79 MB)** |
| **Security Audit** | `npm audit --json` | **4 vulnerabilities (`0` critical, `2` high, `2` moderate)** out of `614` dependencies (`postcss`, `zod`, `next`, `next-intl`) |
| **Lighthouse Scores** | `lighthouse` CLI check | **Unmeasured at baseline** (`lighthouse` CLI not installed; Playwright Chromium `1255` present) |
| **Git / Hooks Environment** | `Get-Command git` | **`NO_GIT`** (`git` binary is not installed on host and `d:\DYPTC` has no `.git` repository; CI/pre-commit files must still be prepared cleanly) |

---

## 2. Category-by-Category Concrete Findings

### A. Testing (Baseline `78` → Target `100`, Highest Priority)
1. **No test coverage instrumentation or thresholds**: `vitest.config.ts` has no coverage configuration (`provider: 'v8'`, `thresholds: { lines: 85, functions: 85, branches: 85, statements: 85 }`), `@vitest/coverage-v8` is missing from `package.json`, and scripts `test:watch` and `test:coverage` do not exist (`package.json:6-15`).
2. **Vitest CJS/ESM warning**: `vitest.config.ts:1` logs `ESM syntax in a file loaded as CommonJS` on every run (`vitest.config.ts` vs `.mts` or ESM package setup).
3. **Zero React Testing Library (RTL) component tests**: `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, and `jsdom` are absent; zero UI tests cover `WorkerPreviewCard`, `DiscoverClient` filters, `PostJobForm`, `LanguageSwitcher`, `AccessibilityControls`, `WorkerQrCard`, or empty/loading/error states.
4. **Zero API route tests**: All `42` endpoints in `src/app/api/**` lack automated tests for Zod rejection (`400`), unauthenticated rejection (`401`), role/ownership (`403` IDOR protection), rate limiting (`429`), success paths, and mocked Gemini fallback behavior.
5. **Untested business logic & i18n parity**:
   - Missing unit tests for `searchWorkers()` & `getWorkerDetails()` (`src/lib/services/workers-service.ts`), `createJobPost()`, `applyToJob()`, `transitionApplicationStatus()` (`src/lib/services/jobs-service.ts`), `confirmJobCompletion()`, `submitVerifiedReview()`, `replyToReview()` (`src/lib/services/trust-service.ts`), QR ID parsing (`extractWorkerId`), wage benchmark calculations (`CITY_MULTIPLIER`), Zod schemas, and edge cases (empty inputs, invalid IDs, expired OTP, Hindi/Marathi UTF-8 strings, special characters).
   - No automated parity check verifying identical nested translation keys across `src/messages/en.json`, `src/messages/hi.json`, and `src/messages/mr.json`.
6. **Flaky/Incomplete E2E + zero `@axe-core/playwright`**:
   - `tests/e2e/kaamsetu.spec.ts:10-16` failed during Phase 0 because `page.goto('/auth?role=worker')` ran immediately after clicking `'English'` before `fetch('/api/locale')` + `router.refresh()` settled (verified via `test-results/.../error-context.md`, which showed the Hindi form `पूरा नाम`).
   - Current single E2E test skips portfolio file upload verification, `/scan` QR lookup, `/admin` approval & moderation flow, `/settings` / offline & low-data toggles, and mobile viewport (`320px`/`390px`) checks.
   - Zero `@axe-core/playwright` WCAG violation checks exist.
7. **Missing CI & test documentation**: No `.github/workflows/ci.yml`, no `TESTING.md`, and no coverage badge in `README.md`.

---

### B. Code Quality (Baseline `86` → Target `100`)
1. **TypeScript strictness gaps**: `tsconfig.json` lacks `"noUncheckedIndexedAccess": true` (and complementary flags such as `"noImplicitOverride": true`, `"forceConsistentCasingInFileNames": true`). Running `npx tsc --noEmit --noUncheckedIndexedAccess` immediately surfaces **127 errors** in:
   - `scripts/seed.ts` (loop index `o` unchecked)
   - `src/app/page.tsx` (`WORKERS_SEED[0]` / `[2]` / `[4]` / `[8]` / `[13]` / `[19]`)
   - `src/app/api/ai/portfolio-assist/route.ts`, `src/app/api/ai/team-builder/route.ts`, `src/app/api/assessments/route.ts`, `src/app/api/auth/demo-switch/route.ts`
   - `src/lib/ai/fallbacks.ts`, `src/lib/ai/matching-engine.ts`, `src/lib/services/jobs-service.ts`, `src/lib/services/workers-service.ts`
   - `src/data/seed/workers.ts`, `src/components/kaamsetu/{assessments-client,portfolio-manager,post-job-form,qr-scanner-client,safety-client,trade-icon,worker-map,worker-profile-editor}.tsx`
   - `tests/unit/matching-and-ai.test.ts`
2. **Unsafe casts & raw globals**:
   - `src/components/kaamsetu/discover-client.tsx:125` and `src/components/kaamsetu/voice-onboard-client.tsx:61` duplicate `window as unknown as { SpeechRecognition ... }` casts instead of shared typed Web Speech declarations.
   - `src/components/kaamsetu/discover-client.tsx:315` uses `.filter(Boolean) as WorkerWithDistance[]` type assertion instead of a type guard.
   - `console.error` used directly in `src/app/error.tsx:16` and `console.log`/`console.error` in `scripts/seed.ts` without a structured logger utility.
3. **Oversized files & flat architecture**:
   - Features live in flat folders (`src/components/kaamsetu/` with 32 files, `src/lib/services/` with 3 large files) rather than clear domain modules (`workers`, `jobs`, `trust`, `qr`, `ai`, `i18n`, `admin`, centralized `schemas/` and `constants/`).
   - Files significantly exceeding ~200 lines:
     - `src/data/seed/workers.ts` (`2,154` lines), `src/data/seed/jobs-and-customers.ts` (`874` lines)
     - `src/components/kaamsetu/discover-client.tsx` (`964` lines)
     - `src/components/kaamsetu/worker-profile-editor.tsx` (`770` lines)
     - `src/components/kaamsetu/dashboard-client.tsx` (`707` lines)
     - `src/components/kaamsetu/portfolio-manager.tsx` (`681` lines)
     - `src/lib/services/workers-service.ts` (`500` lines), `src/lib/services/trust-service.ts` (`500` lines), `src/lib/services/jobs-service.ts` (`471` lines), `src/lib/store/demo-store.ts` (`471` lines)
     - `src/components/kaamsetu/post-job-form.tsx` (`415` lines), `src/components/kaamsetu/voice-onboard-client.tsx` (`407` lines), `src/types/domain.ts` (`396` lines), `src/app/worker/[workerId]/page.tsx` (`383` lines), `src/components/kaamsetu/auth-client.tsx` (`382` lines), `src/components/kaamsetu/reviews-client.tsx` (`382` lines), `src/components/kaamsetu/jobs-feed-client.tsx` (`379` lines), `src/components/kaamsetu/job-detail-client.tsx` (`376` lines), `src/app/page.tsx` (`368` lines), `src/components/kaamsetu/admin-client.tsx` (`345` lines), `src/components/kaamsetu/chat-client.tsx` (`345` lines), `src/components/kaamsetu/safety-client.tsx` (`335` lines), `src/components/kaamsetu/qr-scanner-client.tsx` (`327` lines).
4. **Duplicated business logic & magic numbers**:
   - `computeBharosa()` in `src/data/seed/workers.ts:2039-2072` duplicates `calculateBharosaScore()` (`src/lib/trust/bharosa-engine.ts:3-82`) with **divergent formulas** (`/ 50` and `/ 15` vs `/ 40` and `/ 12`).
   - `VERIFICATION_RANK` / verification ordering map duplicated across `src/lib/services/workers-service.ts:40`, `src/lib/services/trust-service.ts:127`, and `src/components/kaamsetu/discover-client.tsx:188`.
   - `CITY_COORDS` / `CITY_MULTIPLIER` / `maxWage >= 2000` magic numbers live inside service/UI components (`src/lib/services/jobs-service.ts:113`, `src/components/kaamsetu/safety-client.tsx:23`, `src/components/kaamsetu/discover-client.tsx:73`) instead of centralized constants/domain helpers.
   - `computeProfileCompleteness()` input assembly repeated identically across `src/app/onboarding/page.tsx`, `src/app/api/workers/profile/route.ts`, `src/lib/services/workers-service.ts`, and `src/components/kaamsetu/worker-profile-editor.tsx`.
5. **Inconsistent API error handling & invalid Tailwind class**:
   - At least 15 route handlers call `await req.json()` outside `try/catch` (`src/app/api/admin/*`, `/api/applications/*`, `/api/assessments`, `/api/completions/confirm`, `/api/direct-requests*`, `/api/earnings`, `/api/endorsements`, `/api/messages`, `/api/notifications`, `/api/reports`, `/api/reviews*`, `/api/saved-workers`, `/api/verifications`), causing unhandled `500` errors on malformed JSON payloads instead of clean `400` responses; no shared `Result` / `AppError` utility.
   - `src/components/kaamsetu/worker-qr-card.tsx:185` uses invalid Tailwind size class `h-42 w-42`.
6. **Linting, formatting & repo hygiene**:
   - `eslint.config.mjs` omits `jsx-a11y` strict checks, `import/order`, Prettier formatting config, and `.prettierrc`.
   - Unused dev/prod dependency audit (`knip`/`depcheck`) not yet configured, `debug.log` (Chromium DNS warning log) sits in repo root, and missing `ARCHITECTURE.md`, `CONTRIBUTING.md`, `TESTING.md`, `FEATURES.md`, `SECURITY.md`, `ACCESSIBILITY.md`.

---

### C. Security (Baseline `95` → Target `100`)
1. **CRITICAL — Unprotected Demo Switcher in Non-Demo Environments (`src/app/api/auth/demo-switch/route.ts`)**:
   - `POST /api/auth/demo-switch` does **not** verify `isDemoMode()`! Even with real Supabase credentials in production, anyone can POST `{ "persona": "admin" }` and obtain a signed admin session cookie.
   - Additionally, `src/lib/env.ts:9-14` auto-enables Demo Mode if Supabase keys are absent (`!isSupabaseConfigured()`), even in `NODE_ENV === 'production'` when `NEXT_PUBLIC_DEMO_MODE` is not explicitly `'true'`.
2. **CRITICAL — Hardcoded Default `SESSION_SECRET` (`src/lib/env.ts:20-25`, `.env.local:4`)**:
   - `getSessionSecret()` falls back to hardcoded string `'kaam-setu-local-demo-signing-secret-2026-change-in-prod'` whenever `SESSION_SECRET` is omitted, enabling HMAC session forgery if misconfigured in production.
3. **HIGH — Stored XSS in Map Popups (`src/components/kaamsetu/worker-map.tsx:85-104`)**:
   - Worker profile strings (`w.full_name`, `w.occupation_en`, `w.area`, `w.city`, `w.worker_id`) are interpolated unescaped into HTML inside Leaflet `bindPopup()`, enabling arbitrary HTML/script injection if a worker enters malicious characters in their name or area.
4. **HIGH — PII Exposure / Privacy Control Bypass (IDORs & Excess Data)**:
   - `src/app/api/workers/[workerId]/route.ts:20-28`: exposes `worker.email` and unrounded `latitude`/`longitude` even when `show_exact_location === false`, and unlocks raw `phone` for *any* logged-in session rather than owner or explicit hiring consent. `src/app/worker/[workerId]/page.tsx:72,150` similarly displays exact `pincode` unconditionally and grants `phone` visibility to any logged-in session without consent/hiring check.
   - `src/app/api/workers/route.ts:40-43`: strips `phone` when `!show_phone_public` but still leaks `email` and exact coordinates (`latitude`/`longitude`).
   - `src/app/api/work-history/route.ts:10-21` & `src/app/work-history/page.tsx:15-35`: returns full `WorkerSeed` (including raw `phone`, `email`, exact coords!) to unauthenticated `?workerId=...` requests.
   - `src/app/api/jobs/[jobId]/route.ts:21-22` & `src/app/jobs/[jobId]/page.tsx:28`: exposes all `applications` (worker notes, rates, worker IDs) to unauthenticated users and third parties instead of scoping to the job poster, the applying worker, or admin.
   - `src/app/api/portfolio/route.ts:42-45`: `GET /api/portfolio` unauthenticated dumps all `store.projects`.
5. **HIGH — Weak Input Validation, Unknown Fields, & Aadhaar Bypass**:
   - Zero Zod schemas across `src/app/api/**` use `.strict()` to reject unexpected fields.
   - `GET /api/workers` (`src/app/api/workers/route.ts:10-37`) and `GET /api/jobs` (`src/app/api/jobs/route.ts:35-43`) read raw `Number(sp.get(...))` without Zod validation (`NaN`, negative bounds, invalid strings).
   - `submitVerificationRequest()` (`src/lib/services/trust-service.ts:64-73`) only blocks full 12-digit Aadhaar when `doc_type === 'aadhaar_last4'`; choosing `eshram` or typing a 12-digit Aadhaar in `submitted_notes` bypasses the protection.
   - `MediaItemSchema.url` (`src/app/api/portfolio/route.ts:12`), `site_photo_urls` (`src/app/api/jobs/route.ts:24`), `photo_urls` (`src/app/api/reviews/route.ts:17`), and `attachmentUrl` (`src/app/api/messages/route.ts:12`) allow arbitrary URL schemes (`javascript:`, `data:text/html`) without scheme/MIME validation.
6. **HIGH — Incomplete Upload Hardening (`src/lib/client/media-utils.ts`, `/api/portfolio`, `/api/ai/portfolio-assist`)**:
   - No magic-byte inspection on uploaded images/videos (only trusts browser `file.type` client-side, and zero server-side magic-byte or MIME allowlist validation!).
   - Video metadata sets `hasExif: true` unconditionally (`media-utils.ts:76`).
   - Server blindly trusts client-supplied `file_hash_sha256` and `has_exif` instead of computing/verifying server-side from uploaded bytes and stripping EXIF GPS before persisting public images!
7. **MEDIUM — Missing Rate Limits, Security Headers, & Incomplete DPDP Erasure**:
   - Zero rate limiting or brute-force lockout on `/api/auth/otp/send`, `/api/auth/otp/verify`, `/api/auth/demo-switch`, `/api/workers`, `/api/jobs`, `/api/portfolio`, `/api/verifications`, `/api/messages`, `/api/ai/job-assist`, `/api/ai/team-builder`, `/api/assessments`.
   - `src/lib/security/rate-limit.ts` never prunes expired entries from memory.
   - `next.config.ts:16-25` lacks `Content-Security-Policy`, `Strict-Transport-Security`, and `Permissions-Policy`.
   - `src/app/api/locale/route.ts:18-23` sets cookie without HTTPS `secure` awareness.
   - `src/app/api/account/delete/route.ts` only clears the session cookie without erasing/anonymizing user profile, applications, messages, or notifications; `src/app/api/account/export/route.ts` omits messages, applications, reviews, direct requests, and verifications, and leaves unsanitized `session.id` in `Content-Disposition`; no dedicated `/privacy` page exists.
   - `supabase/migrations/0003_rls_and_storage.sql:242-246`: storage `INSERT` policy does not constrain `bucket_id` or user folder prefix, and `id-docs` lacks owner/admin `SELECT` policy; `reviews` lacks worker-reply update RLS policy.
8. **Dependency Advisories & Missing Security Policy**:
   - `npm audit --json` reports `2 high` (`postcss` via `next`, `zod < 4.6.6`) and `2 moderate` (`next`, `next-intl`).
   - `generateWorkerId()` (`src/lib/utils.ts:24-29`) uses `Math.random()` instead of `crypto.randomInt()`.
   - Missing `SECURITY.md`, `public/.well-known/security.txt`, and Dependabot config (`.github/dependabot.yml`).

---

### D. Accessibility (Baseline `96` → Target `100`)
1. **No Skip Link or Landmarks Target**: `src/components/kaamsetu/app-shell.tsx` omits a `"Skip to content"` anchor and `id="main-content"` target on `<main>`.
2. **Broken Heading Hierarchy (`heading-order`)**: `src/components/ui/card.tsx:27` hardcodes `<h3>` for `CardTitle`, producing skipped heading levels (`<h1>` → `<h3>` with no `<h2>`, confirmed on `/auth` snapshot in `error-context.md:65-75`) across `/auth`, `/discover`, `/jobs`, `/verify`, `/reviews`, `/admin`, `/assessments`, `/safety`, `/settings`, `/team-builder`, and missing `<h1>` altogether on `/onboarding` and `/jobs/new`.
3. **Dynamic `<html lang>` & Inline Language Marks**: `LanguageSwitcher` (`src/components/kaamsetu/language-switcher.tsx`) relies solely on `router.refresh()` without updating `document.documentElement.lang` immediately or tagging inline Hindi/Marathi terms (`lang="hi"` / `lang="mr"`), and hides inside the mobile header (`hidden sm:inline-flex` in `app-shell.tsx:136`). Active nav links in `app-shell.tsx` omit `aria-current="page"`.
4. **Touch Targets `< 44×44px`**:
   - `src/components/kaamsetu/accessibility-controls.tsx:69,84,99`: `min-h-[36px]`.
   - `src/components/kaamsetu/language-switcher.tsx:57`: `min-h-[36px]`.
   - `src/components/kaamsetu/app-shell.tsx:144,152,175`: chat/notification icon links `h-10 w-10` (`40px`) and logout `size="sm"` (`min-h-[38px]`).
   - `src/components/kaamsetu/discover-client.tsx:730`: save heart button `h-9 w-9` (`36px`), `size="sm"` action buttons (`38px`).
   - `src/components/kaamsetu/safety-client.tsx:144,150`: emergency inputs `h-9 min-h-[38px]`.
5. **Unassociated Form Labels & Missing Error Semantics**:
   - `discover-client.tsx:475-573`: Filter `<label>` elements lack `htmlFor` matching `id`s on inputs/selects/sliders; Sort/Save/Remove controls lack clean accessible feedback.
   - `voice-onboard-client.tsx:312-386`: Review screen `<Label>` elements lack `htmlFor`/`id` bindings; transcript textarea has no `<Label>`.
   - `reviews-client.tsx:274-286`: Rating star buttons have no `aria-label` (e.g., `Rate Work Quality 5 out of 5`) or `aria-pressed`.
   - `portfolio-manager.tsx:294,309,340`: File upload inputs lack accessible `htmlFor`/`aria-label`, caption-language `<select>` lacks an accessible name, and `<video>` has no `<track kind="captions">` / transcript fallback note.
   - `safety-client.tsx:140-224` & `team-builder-client.tsx:83-95`: Emergency inputs, trade/city selects, and project brief fields lack explicit `<Label htmlFor>` associations.
   - Form error displays mostly omit `aria-invalid` and `aria-describedby` linking invalid fields to their `role="alert"` messages.
6. **Reduced Motion, System Color Scheme & Non-Visual Map/Audio Parity**:
   - `src/app/globals.css` has no `@media (prefers-reduced-motion: reduce)` rule; `settings-client.tsx` / `accessibility-controls.tsx` do not initialize from `prefers-color-scheme: dark`.
   - `WorkerMap` (`src/components/kaamsetu/worker-map.tsx`) offers no keyboard-accessible text directory / fallback table inside the map view for screen-reader users.
   - Missing `ACCESSIBILITY.md`.

---

### E. Problem Statement Alignment (Baseline `94` → Target `100`)
1. **Stale Phase Banner Copy**:
   - `src/messages/en.json:35,98-99`, `src/messages/hi.json:35,98-99`, and `src/messages/mr.json:35,98-99` still display `"Phase 0 Foundation Ready"` / `"Full portfolio editor, QR card export, and search roll out in Phase 1"`.
   - `src/app/onboarding/page.tsx:148` displays `"Phase 1 MVP Core Active"`, and `src/app/design-system/page.tsx:19` says `"KAAM-SETU Design System (Phase 0)"`.
2. **Partial Multilingual Coverage Across Secondary Pages**: Only `/`, `/auth`, `/onboarding`, `/offline`, and `/not-found` consume `src/messages/{en,hi,mr}.json`. Core workflows (`/discover`, `/jobs`, `/worker/[workerId]`, `/verify`, `/reviews`, `/admin`, `/safety`, `/impact`, `/work-history`, `/assessments`, `/team-builder`, `/chat`, `/dashboard`, `/settings`) contain hardcoded English headings/buttons instead of `next-intl` translations.
3. **Contact Consent Gating on Public Profile**: On `/worker/[workerId]` (`src/app/worker/[workerId]/page.tsx:72`), logging in as *any* user automatically reveals `worker.phone` even when `show_phone_public === false`, rather than requiring worker consent / hiring enquiry relationship (`customer consent unlock`). Exact `pincode` is also printed unconditionally regardless of `show_exact_location`.
4. **Impact Page Demo Label & Methodology**: `src/app/impact/page.tsx` does not prominently disclose which metrics are seeded demo figures vs live user transactions, nor does it include a methodology note explaining how `avgTimeToHireHrs` (`3.4 hrs`), `+wage uplift %`, and Bharosa aggregates are computed.
5. **Storytelling & Official Docs Gaps**:
   - Root landing page (`src/app/page.tsx`) tells a 3-step summary but can sharpen the Problem → Solution → Innovation → Feasibility → Impact → Roadmap narrative and add an explicit interactive `"How it works"` anchor/section.
   - Missing root `DEMO.md` (currently only `docs/DEMO_SCRIPT.md`) and `FEATURES.md` checklist mapped 1:1 to all official problem statement requirements.
6. **Direct Availability Date & Demo Mode Banner Clarity**: `worker.available_from_date` is stored in the model/editor (`worker-profile-editor.tsx:591`) but omitted on worker cards/public profile when `availability === 'available_from_date'`.

---

### F. Efficiency (Baseline `100` — Preserve & Optimize)
1. **Heavy Client Bundles (Unnecessary Static Imports)**:
   - `src/components/kaamsetu/worker-qr-card.tsx:14` statically imports `jsPDF`, inflating `/worker/[workerId]` First Load JS to **`309 kB`**. `jsPDF` (and QR canvas export where needed) should be dynamically `import()`ed only on button click (`Download ID Card (PDF)`).
   - `src/components/kaamsetu/work-history-client.tsx:5-6` statically imports both `QRCode` and `jsPDF`, inflating `/work-history` First Load JS to **`255 kB`**. Dynamic import on export will drop initial load dramatically.
2. **Unpaginated Discovery & Job Lists**:
   - `DiscoverClient` (`src/components/kaamsetu/discover-client.tsx`) renders all `55+` worker cards at once without debounced search input or pagination, and `GET /api/workers` / `GET /api/jobs` return unpaginated arrays by default.
3. **Missing Per-Page SEO Metadata & Crawler Files**:
   - Only `src/app/layout.tsx` and `src/app/worker/[workerId]/page.tsx` export `metadata` / `generateMetadata`. Key public/indexed routes (`/`, `/discover`, `/jobs`, `/jobs/[jobId]`, `/impact`, `/safety`, `/scan`, `/assessments`, `/team-builder`, `/work-history`, `/auth`) lack dedicated `metadata` (with Open Graph & Twitter card tags).
   - Missing `src/app/sitemap.ts` (`/sitemap.xml`) and `src/app/robots.ts` (`/robots.txt`).
4. **Offline Cache Strategy**: `public/sw.js` does not cap cached entries or differentiate offline asset vs dynamic document caching cleanly, and should stay lightweight without impacting runtime performance.

---

## 3. Recommended Hardening Order (Phases 1 → 6)

1. **Phase 1 — Testing (`78 → 100`)**: Install `@vitest/coverage-v8`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`, and `@axe-core/playwright`; enforce `>= 85%` coverage thresholds; build unit tests across all engines/utilities/schemas/i18n parity, RTL component tests, API route integration tests, expanded multi-journey E2E + Axe zero-violation suite, `.github/workflows/ci.yml`, `TESTING.md`, and README coverage badge.
2. **Phase 2 — Code Quality (`86 → 100`)**: Enable `noUncheckedIndexedAccess` and fix all `127` diagnostics; eliminate `computeBharosa` & ranking duplication; refactor monolithic components/services into clean domain modules (`features/` + `schemas/` + `lib/` + `services/` + `constants/`) under ~200 lines; centralize Zod schemas, error classes (`Result`/API wrapper), logger utility, and React ErrorBoundary; enforce strict ESLint (`jsx-a11y`, `import/order`) + Prettier + Husky/commitlint config; add `ARCHITECTURE.md` and `CONTRIBUTING.md`.
3. **Phase 3 — Problem Statement Alignment (`94 → 100`)**: Clean stale Phase 0/1 UI text; expand EN/HI/MR translations across app UI; refine worker contact consent gating & `available_from_date` display; add seeded/demo transparency & methodology note on `/impact`; strengthen Problem → Solution → Innovation → Feasibility → Impact → Roadmap storytelling; deliver `FEATURES.md` & `DEMO.md`.
4. **Phase 4 — Security (`95 → 100`)**: Lock down `demo-switch` and Demo Mode strictly to explicit env flag `NEXT_PUBLIC_DEMO_MODE=true`; fail/warn securely if `SESSION_SECRET` is default in production; escape Leaflet popup HTML; fix all PII/IDOR leaks on `/api/workers/*`, `/api/work-history`, `/api/jobs/[jobId]`, `/api/portfolio`; add `.strict()` Zod validation globally + URL scheme allowlist + Aadhaar 12-digit global guard; server-side file upload magic-byte verification, SHA-256 hashing & EXIF GPS stripping; full CSP/HSTS/Permissions-Policy headers; rate limits + OTP lockout; complete `/api/account/delete` & `/privacy` DPDP flow; upgrade vulnerable packages & add `SECURITY.md` + `/.well-known/security.txt` + security tests.
5. **Phase 5 — Accessibility (`96 → 100`)**: Skip-to-content link + semantic landmarks + proper `h1 -> h2 -> h3` hierarchy across every page; `44×44px` minimum touch targets; programmatic `<Label htmlFor>` + `aria-invalid`/`aria-describedby` + live regions; `lang` synchronization; `prefers-reduced-motion` + `prefers-color-scheme`; accessible map text directory & QR/voice fallbacks; run `@axe-core/playwright` on every main route with `0` violations; write `ACCESSIBILITY.md`.
6. **Phase 6 — Efficiency (`100` Preserved) & Final Verification**: Dynamic-import `jsPDF` (`worker-qr-card`, `work-history-client`) to slash First Load JS on `/worker/[workerId]` & `/work-history`; add debounced search & pagination; add per-page OG/Twitter metadata + `sitemap.ts` + `robots.ts`; re-run full baseline suite (lint, typecheck, test+coverage, build, bundle sizes, Lighthouse/axe) and produce `IMPROVEMENT_REPORT.md`.
