# KAAM-SETU Testing & Verification Strategy

## 1. Overview & Quality Gates
KAAM-SETU enforces automated testing across four layers, integrated directly into `npm run build` (`npm run test:coverage && next build`) and GitHub Actions CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)):

1. **Unit Tests (Business Logic, Utilities & Schemas)** — Vitest
2. **UI Component Tests** — Vitest (`jsdom`) + React Testing Library
3. **API Route Integration & Security Tests** — Direct Next.js App Router handler execution (`tests/api/routes.test.ts`)
4. **End-to-End & WCAG Accessibility Tests** — Playwright + `@axe-core/playwright` (`tests/e2e/kaamsetu.spec.ts`)

Coverage thresholds in [`vitest.config.mts`](vitest.config.mts) require **`>= 85%`** across all four V8 metrics (`statements`, `branches`, `functions`, `lines`). Any regression below threshold fails `npm run test:coverage` and blocks `npm run build`.

---

## 2. Running Tests Locally

```powershell
# Run all unit, component, and API tests once
npm test

# Watch mode during development
npm run test:watch

# Enforce >= 85% V8 coverage thresholds (generates coverage/lcov.info & summary)
npm run test:coverage

# Full quality gate: lint + typecheck + coverage + production Next build
npm run lint
npx tsc --noEmit
npm run build

# End-to-End Playwright + @axe-core/playwright WCAG checks (production server on 127.0.0.1:3100)
npx playwright test --reporter=list
```

---

## 3. Verified Coverage Report (Current Run)

Measured from `npm run test:coverage` (`vitest run --coverage`, 6 test suites, 40/40 passed):

| Metric | Threshold | Measured Coverage | Status |
| --- | --- | --- | --- |
| **Statements** | `>= 85%` | **95.46%** | Pass |
| **Branches** | `>= 85%` | **85.50%** | Pass |
| **Functions** | `>= 85%` | **97.39%** | Pass |
| **Lines** | `>= 85%` | **97.57%** | Pass |

Playwright + `@axe-core/playwright`:
- **4/4 End-to-End suites passed (`27.7s`)**:
  1. Worker signup (demo OTP `123456`) -> profile edit -> real PNG portfolio upload -> QR card + EN/HI/MR/EN roundtrip
  2. Discovery 2-worker compare -> public profile -> QR verification scanner (`/scan`) -> customer job post -> worker apply -> shortlist -> hire -> dual completion confirmation -> verified review -> admin verification approval
  3. Low-data toggle -> `/offline` fallback -> `390px` mobile responsive overflow check
  4. Zero `@axe-core/playwright` WCAG violations across all 10 core public routes (`/`, `/auth`, `/discover`, `/jobs`, `/scan`, `/worker/KS-MH-26-A7K2P9`, `/impact`, `/safety`, `/settings`, `/offline`).

---

## 4. Test Suite Structure

- [`tests/setup.ts`](tests/setup.ts) — Shared RTL DOM cleanup & browser stubs
- [`tests/unit/bharosa-and-utils.test.ts`](tests/unit/bharosa-and-utils.test.ts) — Worker ID format/validation, QR payloads, Haversine distance, INR/phone masking, city-adjusted fair wages, Bharosa Score engine, profile completeness, moderation, rate-limiting, session token signing/expiry, env helpers
- [`tests/unit/matching-and-ai.test.ts`](tests/unit/matching-and-ai.test.ts) — Worker-to-job matching & scoring, NL search parser, voice onboarding parser, portfolio/job/team builder fallbacks, prompt-injection sanitization, mocked Gemini API + fallback resilience
- [`tests/unit/services-and-schemas.test.ts`](tests/unit/services-and-schemas.test.ts) — Discovery filtering/sorting, portfolio duplicate/EXIF detection, application pipeline transitions, dual completion & one-review-per-job enforcement, moderation suspension, direct hire threads, `.strict()` Zod schema validation
- [`tests/unit/i18n-parity.test.ts`](tests/unit/i18n-parity.test.ts) — Deep key parity across `en.json`, `hi.json`, `mr.json` and non-empty string enforcement
- [`tests/components/kaamsetu-ui.test.tsx`](tests/components/kaamsetu-ui.test.tsx) — `WorkerPreviewCard`, `LanguageSwitcher`, `AccessibilityControls`, `WorkerQrCard` (QR + A6 PDF export), `DiscoverClient` (filters, compare modal, AI NL search, GPS Near Me, voice search), `PostJobForm` (wage alert, AI Job-Assist, validation, offline handling), `TrustBadges`, `GlobalError`, `Skeleton`
- [`tests/api/routes.test.ts`](tests/api/routes.test.ts) — Health telemetry, OTP & Supabase/demo auth, worker discovery & phone masking, job/application RBAC, Aadhaar 12-digit rejection, admin queues, rate limits (`429`), Gemini HTTP 500 fallback
- [`tests/e2e/kaamsetu.spec.ts`](tests/e2e/kaamsetu.spec.ts) — Full multi-role Playwright journeys + mobile layout + `@axe-core/playwright` audit
