# KAAM-SETU — 3-Minute Live Demo Script

**Live App**: https://dyptc.vercel.app/ (or local `http://localhost:3000` with `NEXT_PUBLIC_DEMO_MODE=true`)
**Demo OTP**: `123456` (when Demo Mode banner is active)

---

## 0:00 – 0:30 | Problem, First-Screen Language Switch & Mission
1. Open `/` — point out **English / हिन्दी / मराठी** switcher directly on the first screen, Accessibility ribbon (**Large Text**, **High Contrast**, **Low-Data Mode**), and the **Digital Worker ID** preview (`KS-MH-26-A7K2P9`).
2. Switch instantly to **हिन्दी** or **मराठी**, showing full UI localization (`NextIntlClientProvider` + Noto Sans Devanagari), then switch back to **English**.
3. Scroll briefly to the interactive **"How KAAM-SETU Works"** tabs (`Workers` / `Customers & Contractors` / `Verifiers`) and the **Problem -> Solution -> Innovation -> Feasibility -> Roadmap** story band.

## 0:30 – 1:15 | Worker Onboarding, Portfolio Upload & QR ID Card
1. Navigate to `/auth`, choose **Skilled Worker**, enter Name + 10-digit Indian phone + Demo OTP `123456` (or click **Worker: Ramesh Kamble** demo persona).
2. Mention `/onboarding/voice` (hands-free Hindi/Marathi spoken onboarding) and open `/portfolio` to showcase the **Before/After slider**, compression, SHA-256 duplicate guard, and EXIF check.
3. Open `/worker/KS-MH-26-A7K2P9`: show the transparent **Bharosa Score (0–100) breakdown**, skill badges, endorsements, consent-gated phone masking, and click **Download ID Card (A6 PDF)**.

## 1:15 – 2:00 | Natural-Language AI Discovery, Compare & QR Scan
1. Open `/discover` and click the sample query **`"mujhe kal Pune mein ek electrician chahiye"`** (Gemini AI parses Hinglish -> trade + city + availability, with zero-failure deterministic fallback).
2. Click **Compare** on 2 workers -> open **Side-by-Side Worker Comparison** modal, then toggle **Map** to show clustered OpenStreetMap pins.
3. Visit `/scan`, verify `KS-MH-26-A7K2P9` -> demonstrate instant **`valid` / `suspended` / `unverified`** live authenticity check.

## 2:00 – 2:40 | Hiring Pipeline, Dual-Confirmed Reviews & Admin Verification
1. Switch to **Customer: Ananya Deshmukh** at `/auth`, post a job on `/jobs/new` (notice fair-wage minimum benchmark alert if budget dips below local rate), then visit `/jobs` or **AI Team Builder** (`/team-builder`).
2. Highlight dual-confirmed completion (`/reviews` — both worker and customer must confirm before any verified rating can be submitted, preventing fake reviews).
3. Switch to **Admin / Verifier** at `/admin` to approve masked Aadhaar (`XXXX-XXXX-4829` — full 12-digit Aadhaar blocked at API) or moderate reports.

## 2:40 – 3:00 | Safety, Certificates & Measurable Impact
1. Visit `/safety` (Fair Wage Calculator, PPE safety checklist, 1-tap SOS `112`, Non-Payment dispute filing) and `/work-history` (downloadable QR-verifiable experience certificates for bank loans/welfare).
2. Finish on `/impact` showing transparent demo KPIs, city/language split, and methodology note.
