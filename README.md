# KAAM-SETU
# Website: https://dyptc.vercel.app/

[![Vitest Coverage](https://img.shields.io/badge/Coverage-95.5%25%20Stmts%20%7C%2085.5%25%20Branches-15803D)](./TESTING.md)
[![WCAG Axe](https://img.shields.io/badge/Axe%20WCAG-0%20Violations-0F2A4A)](./tests/e2e/kaamsetu.spec.ts)
[![CI Workflow](https://img.shields.io/badge/CI-GitHub%20Actions-BA3D08)](./.github/workflows/ci.yml)
> **Har Hunar Ki Pehchaan. Har Worker Ko Kaam.**
> *Digital Professional Identity, Verified Work Portfolio & Employment Ecosystem for India's Skilled Workforce*

Built for **PromptWars × HackAegis × DYPTC** (Domain: Social Impact | Workforce Technology | Employment & Skill Digitization).

---

## 1. Quick Start (Demo Mode — Zero Setup Required)

KAAM-SETU ships with **55 realistic Indian workers** across 12 skilled trades and 8 cities, **18 jobs**, before/after work portfolios, reviews, work certificates, and an interactive **Demo Mode** (OTP `123456` + 1-Click Persona Switcher).

```powershell
# 1. Install dependencies
npm install

# 2. Start development server (uses .env.local with NEXT_PUBLIC_DEMO_MODE=true)
npm run dev
```

Open `http://localhost:3000`:
- Switch instantly between **English**, **हिन्दी**, and **मराठी** on the first screen.
- Visit `/auth` to sign in via Phone OTP (`123456`) or launch a 1-click Demo Persona (**Worker**, **Customer**, **Contractor**, or **Admin Verifier**).

## Run with Docker

Docker Compose builds and runs the production image in Demo Mode by default:

```powershell
docker compose up --build
```

Open `http://localhost:3000`. To use Supabase or Gemini, copy `.env.example` to `.env`, configure the values there, and rebuild. Set a unique `SESSION_SECRET` of at least 32 characters and set `NEXT_PUBLIC_DEMO_MODE=false` when running outside Demo Mode. Public Supabase values are embedded at image build time, so rebuild after changing them.

Stop the container with `docker compose down`.

---

## 2. Production Setup (Supabase + Gemini AI + Vercel)

### Environment Variables (`.env.example`)
Copy `.env.example` to `.env.local` (for local) or Vercel Project Settings:

| Variable | Visibility | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_NAME` | Public | Display brand (`KAAM-SETU`) |
| `NEXT_PUBLIC_APP_URL` | Public | Canonical URL used in QR codes & certificates |
| `NEXT_PUBLIC_DEMO_MODE` | Public | `true` for seeded demo fallback; `false` for strict Supabase |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Used strictly in `scripts/seed.ts` |
| `SESSION_SECRET` | Server-only | HMAC-SHA256 signing key for session cookies |
| `GEMINI_API_KEY` | Server-only | Google Gemini API key (never exposed to browser) |
| `GEMINI_MODEL_TEXT` | Server-only | Default `gemini-2.5-flash` |
| `GEMINI_MODEL_VISION` | Server-only | Default `gemini-2.5-flash` |

### Database Migrations & Seeding (Supabase)
1. Create a new Supabase project.
2. Execute SQL migrations in order via Supabase SQL Editor:
   - `supabase/migrations/0001_extensions_and_enums.sql`
   - `supabase/migrations/0002_core_tables.sql`
   - `supabase/migrations/0003_rls_and_storage.sql`
   - `supabase/migrations/0004_functions_and_views.sql`
3. Seed all 12 occupations, 55 workers, 7 customers/admin, 18 jobs, and portfolios:
   ```powershell
   npm run seed
   ```

### Deploy to Vercel
1. Push repository to GitHub/GitLab or run `npx vercel`.
2. Add the environment variables above in Vercel Dashboard (keep `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `SESSION_SECRET` server-only).
3. `vercel.json` pins deployment to `bom1` (Mumbai) with security headers and no-cache on `/sw.js`.

---

## 3. Architecture Overview

```mermaid
flowchart TD
    Client["Mobile-First Next.js App + PWA Shell (EN / HI / MR)"]
    Client -->|"App Router SSR & Client Islands"| Routes["Pages: /, /discover, /worker/[id], /jobs, /dashboard, /admin, /impact, /safety"]
    Client -->|"QR / PDF / Compression"| BrowserLibs["qrcode + html5-qrcode + jsPDF + Leaflet + Web Speech API"]
    Routes -->|"Zod-Validated JSON"| API["Next.js Server Route Handlers (/api/*)"]
    API -->|"Signed HTTP-only Cookie / Supabase Auth"| Auth["Dual-Mode Session Layer"]
    API -->|"Server-Only Timeout + Fallback"| Gemini["Google Gemini API (Text, Vision, Audio)"]
    API -->|"Postgres + RLS + Storage"| DB["Supabase DB (28 Tables) or Seeded Demo Store"]
```

### Scalability & Security Architecture
- **Stateless Server Handlers**: All API routes are stateless and horizontally scalable on Vercel serverless functions (`bom1`).
- **Indexed Geo & Search Queries**: SQL schema indexes `occupation_id`, `(city, area)`, `pincode`, `(latitude, longitude)`, `availability`, `rating_avg`, `bharosa_score`, plus GIN index on `specialisations` and pure-SQL `haversine_km()` function.
- **CDN & Low-Bandwidth Media**: Client-side canvas image compression before upload (`src/lib/client/media-utils.ts`), SHA-256 duplicate-hash checking, and JPEG EXIF inspection.
- **Privacy & DPDP Act (India)**: Masked phone numbers until consent/login, area-only public display option, strict regex block prohibiting full 12-digit Aadhaar storage (`aadhaar_last4` only), JSON portability export (`/api/account/export`), and deletion endpoint (`/api/account/delete`).
- **Queue-Ready Notifications**: Notification events emit via `pushNotification()` abstraction, ready to fan out to FCM Web Push, MSG91/Twilio SMS, or WhatsApp Business API queues.

---

## 4. Data Model (28 PostgreSQL Tables)
Defined across `supabase/migrations/0001..0004`:
`users`, `occupations`, `skills`, `worker_profiles`, `worker_skills`, `customer_profiles`, `portfolio_projects`, `portfolio_media`, `jobs`, `job_skills`, `applications`, `direct_requests`, `messages`, `reviews`, `review_ratings`, `verifications`, `id_documents`, `reports`, `notifications`, `saved_workers`, `endorsements`, `skill_assessments`, `assessment_attempts`, `badges`, `work_history`, `qr_scans`, `profile_views`, `audit_logs`.

---

## 5. Feature Checklist

### 7 Core Features
1. **Digital Worker Profiles** (`/auth`, `/onboarding`, `/onboarding/profile`, `/worker/[workerId]`): Phone+OTP + email fallback, unique `KS-<STATE>-<YY>-<6CHAR>` ID, completeness meter + nudges, privacy switches, SEO-friendly public card.
2. **Work Portfolio & Project Showcase** (`/portfolio`): Client-compressed photo/video upload with progress & retry, **Before/After slider**, lightbox, category filters, verification states, SHA-256 duplicate & EXIF authenticity checks.
3. **Worker Discovery & Search** (`/discover`): Multi-filter search (trade, experience, availability, ₹ wage, rating, verification, language, GPS Haversine distance radius, tools, transport), 5 sort modes, **Leaflet OpenStreetMap** pin clusters, **3-worker side-by-side Compare**, shortlist & recently viewed.
4. **Job Posting & Employment** (`/jobs`, `/jobs/new`, `/jobs/[jobId]`, `/chat`): Multi-worker job posts, 1-tap apply, 6-stage pipeline (`Applied → Shortlisted → Interview/Call → Hired → Completed / Rejected`) with timestamps, Direct Hire Enquiries, text/image/voice-note chat + Call/WhatsApp links.
5. **Trust & Verification System** (`/verify`, `/reviews`, `/admin`): 3-tier verification (`L1 Phone`, `L2 Masked ID`, `L3 Work & Portfolio`), dual-confirmed job completion, 5-dimension reviews + 1-time worker reply, transparent **Bharosa Score (0–100)**, rate-limited abuse reports & Admin suspension queue.
6. **QR-Based Digital Worker Identity** (`/worker/[workerId]`, `/scan`): Live QR generation, **printable A6 PDF ID card** (`jsPDF`), WhatsApp share, `html5-qrcode` camera/image scanner with live `valid` / `unverified` / `suspended` check.
7. **Role Dashboards & Notifications** (`/dashboard`, `/notifications`, `/admin`): Worker availability toggle, earnings tracker, analytics; Customer/Contractor headcount & spend tracker; Admin verification & moderation queues.

### 12 Additional Innovative Differentiators
1. **Voice Onboarding in Regional Languages** (`/onboarding/voice`) with Hindi/Marathi Web Speech API & TTS read-back.
2. **Multilingual UI (`English`, `हिन्दी`, `मराठी`)** with first-screen switcher & Devanagari typography.
3. **AI-Assisted Portfolio Creation** with Gemini Vision + Hindi/Marathi auto-captioning.
4. **Natural-Language & Voice Search** (`"mujhe kal Pune mein ek electrician chahiye"`).
5. **AI Job-Assist** & **AI Recommendations / Skill Matching** with human-readable match explanations.
6. **Practical Skill Assessments & Badges** (`/assessments`) with audio read-aloud & offline question bank.
7. **Contractor AI Team Builder** (`/team-builder`) proposing multi-trade crews & live matched workers.
8. **Digital Work History & QR-Verifiable PDF Certificates** (`/work-history`) for loans & welfare schemes.
9. **Fair Employment & Worker Safety Toolkit** (`/safety`) with city wage benchmarks, PPE checklists, Emergency SOS (`112`), and non-payment reporting.
10. **Public Impact & Transparency Dashboard** (`/impact`).
11. **Peer Endorsements & WhatsApp Referral Invites** (`src/components/kaamsetu/endorsements-panel.tsx`).
12. **Accessibility & Low-Bandwidth PWA** (Large Text, High Contrast, Dark Mode, Low-Data Mode, offline shell).

---

## 6. Project Structure & Scripts

```
src/
├── app/            # Next.js 15 App Router pages + /api/* route handlers
├── components/
│   ├── kaamsetu/   # Domain client islands & navigation shell
│   └── ui/         # Accessible UI primitives + ErrorBoundary
├── constants/      # Centralized domain constants & rate-limit budgets
├── data/seed/      # 55 seeded Indian workers, 12 trades, 18 jobs, portfolios
├── features/       # Domain facades & modular sub-views (discovery, dashboard, portfolio, workers, jobs, trust, qr, ai, i18n, admin)
├── i18n/ & messages/ # next-intl configuration + EN/HI/MR dictionaries
├── lib/            # logger.ts, errors.ts, utils.ts, env.ts, auth/, ai/, qr/, trust/, services/, security/
└── schemas/        # Strict .strict() Zod validation schemas
```

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run lint` | Run Next ESLint (`jsx-a11y/recommended`, `import/order`, strict TS rules) |
| `npm run typecheck` | Run strict `tsc --noEmit` (`strict: true`, `noUncheckedIndexedAccess: true`) |
| `npm test` / `npm run test:watch` | Run Vitest unit, component & API tests |
| `npm run test:coverage` | Enforce `>= 85%` V8 coverage on statements, branches, functions & lines |
| `npm run build` | Run `test:coverage` gate followed by `next build` |
| `npm run test:e2e` | Run Playwright E2E & `@axe-core/playwright` WCAG audit |
| `npm run seed` | Seed Supabase PostgreSQL database (`scripts/seed.ts`) |

---

## 7. Known Limitations, Roadmap & Documentation

- **Simulated Demo Mode vs Live External Providers**: SMS OTP (`123456` in explicit demo mode), DigiLocker eKYC, and WhatsApp Business alerts are documented abstractions ready to swap with production Indian gateways (`MSG91`, `Setu`/`DigiLocker`, `WhatsApp Cloud API`).
- **Roadmap**: Offline Background Sync queue for rural job/portfolio drafts, DigiLocker OAuth verification, UPI milestone escrow integration, and additional regional languages (Tamil, Telugu, Kannada, Bengali, Gujarati).
- **License**: MIT License.
- **Docs**: [`ARCHITECTURE.md`](./ARCHITECTURE.md) • [`TESTING.md`](./TESTING.md) • [`CONTRIBUTING.md`](./CONTRIBUTING.md) • [`AUDIT.md`](./AUDIT.md)

- [3-Minute Demo Walkthrough Script](docs/DEMO_SCRIPT.md)
- [Pitch Outline, Limitations & Roadmap](docs/PITCH_AND_LIMITATIONS.md)
