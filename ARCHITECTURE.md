# KAAM-SETU Architecture

## 1. High-Level System Overview

```mermaid
flowchart LR
    U["Skilled Worker / Customer / Contractor / Admin\n(EN / HI / MR · Low-Data · High-Contrast)"] --> Shell["Next.js 15 App Router + PWA Shell\n(src/app + public/sw.js)"]
    Shell --> Features["Domain Feature Views & Components\n(src/features/* + src/components/kaamsetu/*)"]
    Features -->|"Zod-Validated JSON"| API["Next.js Server Route Handlers\n(src/app/api/*)"]
    API -->|"Signed HMAC-SHA256 / Supabase Auth"| Auth["Session & RBAC Layer\n(src/lib/auth/session.ts)"]
    API --> Domain["Services, Engines & Fallbacks\n(src/lib/services/*, trust/*, qr/*, ai/*)"]
    Domain -->|"Seeded Store (Demo Flag Only)"| DemoStore["In-Memory Demo Store\n(src/lib/store/demo-store.ts)"]
    Domain -->|"Production Postgres + RLS"| Supabase["Supabase Database & Storage\n(supabase/migrations/0001..0004.sql)"]
    Domain -->|"Timeout + Prompt-Sanitized JSON"| Gemini["Google Gemini API\n(Text / Vision with Deterministic Fallbacks)"]
```

## 2. Core Data Flow (Trust & Hiring Pipeline)

```mermaid
sequenceDiagram
    participant W as Worker
    participant C as Customer / Contractor
    participant API as Next.js Route Handlers
    participant T as Trust & Matching Engine
    participant A as Admin Verifier

    W->>API: OTP Auth + Profile Update -> Assign KS-<STATE>-<YY>-<6CHAR>
    W->>API: Upload Portfolio (SHA-256 + EXIF Check)
    A->>API: PATCH /api/admin/verifications/[id] -> Level 2 / Level 3
    C->>API: GET /api/workers or POST /api/ai/nl-search
    C->>API: POST /api/jobs -> Matches Ranked Workers
    W->>API: POST /api/applications -> Customer Shortlists & Hires
    W->>API: POST /api/completions/confirm
    C->>API: POST /api/completions/confirm (Dual Confirmation Unlocked)
    C->>API: POST /api/reviews -> Recalculates Bharosa Score (0-100)
```

## 3. Directory & Module Boundaries

| Layer | Directory | Responsibility |
| --- | --- | --- |
| **App Routes & Pages** | `src/app/` | Server Components, App Router dynamic pages, and REST API endpoints |
| **Feature Modules** | `src/features/` | Domain facades (`workers`, `jobs`, `trust`, `qr`, `ai`, `i18n`, `admin`) and split UI modules (`discovery`, `dashboard`, `portfolio`) |
| **Shared UI Primitives** | `src/components/ui/` | Accessible Radix/Tailwind primitives (`Button`, `Card`, `Dialog`, `Progress`, `ErrorBoundary`, `Label`, `Badge`) |
| **Validation Schemas** | `src/schemas/` | Strict `.strict()` Zod input/query schemas (`domain-schemas.ts`) |
| **Domain Constants** | `src/constants/` | Geographic state codes, rate-limit budgets, media limits, and UI bounds (`india-workforce.ts`) |
| **Core Utilities & Errors** | `src/lib/` | `logger.ts`, `errors.ts` (`AppError` subclasses & `Result<T, E>`), `utils.ts`, `env.ts` |
| **Domain Services** | `src/lib/services/` | `workers-service.ts`, `jobs-service.ts`, `trust-service.ts` |
| **Trust & QR Engines** | `src/lib/trust/`, `src/lib/qr/` | `bharosa-engine.ts`, `wage-benchmarks.ts`, `worker-qr.ts` |
| **AI & Fallbacks** | `src/lib/ai/` | Prompt sanitization, Gemini REST client, deterministic Indian trade/city fallbacks |
| **Internationalization** | `src/i18n/`, `src/messages/` | `next-intl` configuration and `en.json`, `hi.json`, `mr.json` parity-tested dictionaries |
| **Database Schema** | `supabase/migrations/` | 28 PostgreSQL tables, PostGIS/Haversine helpers, and Row Level Security policies |

## 4. Key Architectural Decisions & Trade-offs

1. **Dual-Mode Storage (Seeded Store vs Supabase Postgres + RLS)**
   - *Decision*: Route handlers interact with clean service functions backed by an in-memory seeded store when `NEXT_PUBLIC_DEMO_MODE=true`, or Supabase PostgreSQL in production.
   - *Trade-off*: Enables zero-config evaluation and repeatable integration testing while requiring strict parity between Zod schemas, demo services, and SQL RLS migrations.
2. **Deterministic AI Fallbacks**
   - *Decision*: Every AI route (`nl-search`, `voice-onboard`, `portfolio-assist`, `job-assist`, `team-builder`, `assessments`) passes structured prompts through `generateStructuredWithFallback()`, falling back seamlessly to rule-based multilingual Indian trade/city parsers if `GEMINI_API_KEY` is absent or upstream Gemini returns HTTP errors.
3. **Service Worker Strategy (`public/sw.js`)**
   - *Decision*: Cache immutable `/_next/static/*` and icon assets cache-first for low-bandwidth 2G/3G networks, use network-first + `/offline` fallback for HTML navigations, and **never** intercept `/api/*` or `?_rsc=` requests so locale switches, auth sessions, and live job state never serve stale RSC payloads.
4. **Heavy Export Code Splitting**
   - *Decision*: Client-side A6 ID card PDF generation and interactive Leaflet map bundles are loaded dynamically or isolated in client islands to keep baseline shared route JS small (`103 kB`).
