# KAAM-SETU — 3-Minute Hackathon Demo Walkthrough Script

**Target Duration:** 3 minutes (180 seconds)
**Mode:** Demo Mode (`http://localhost:3000` or deployed Vercel URL — no real OTP or external keys required)

---

## 0:00 – 0:55 | Minute 1: The Worker Story (Voice-First Digital Identity)
1. **Landing & Regional Accessibility (`/`)**:
   - Open `http://localhost:3000`. Show the headline *"Har Hunar Ki Pehchaan. Har Worker Ko Kaam."*
   - Click **हिन्दी** or **मराठी** on the first-screen Language Switcher to show instant native translation and Large Text / Low-Data toggles.
2. **Voice Onboarding (`/onboarding/voice`)**:
   - Sign in as **Worker: Ramesh Kamble** via 1-Click Demo Switcher on `/auth`.
   - Open `/onboarding/voice`. Select **Hindi Sample** (`"Main Pune Kothrud mein 8 saal se plumber hoon..."`) or speak live; click **Extract Profile with AI** → show structured fields & **Read Aloud** voice playback for low-literacy workers.
3. **Digital Card, Portfolio & QR PDF (`/worker/KS-MH-26-A7K2P9`)**:
   - Open Ramesh's public card (`KS-MH-26-A7K2P9`).
   - Drag the **Before/After Comparison Slider** on his 12-Way DB Panel upgrade.
   - Click **Download ID Card (PDF)** to show the printable A6 QR-enabled card, and **Work Certificates (PDF)** (`/work-history`) for bank loans/schemes.

---

## 0:55 – 1:55 | Minute 2: The Customer & Contractor Story (Discovery → Hire → Confirm)
1. **Natural-Language Discovery & 3-Worker Compare (`/discover`)**:
   - Go to `/discover` and click the sample query `"mujhe kal Pune mein ek electrician chahiye"`.
   - Show AI auto-applying Electrician + Pune + Available filters. Toggle **Map View** (OpenStreetMap pin clusters), then select 2–3 workers and open **Compare Now** side-by-side.
2. **Contractor AI Team Builder (`/team-builder`)**:
   - Open `/team-builder` with `"2-BHK full renovation in Baner Pune"` → click **Propose Team** to show trade headcount (Mason, Plumber, Electrician, Carpenter, Painter), ₹ labor estimate, and ranked local workers per role.
3. **Job Posting, Pipeline & Chat (`/jobs`, `/jobs/new`, `/chat`)**:
   - Switch to **Customer: Ananya Deshmukh** at `/auth`, inspect `/jobs/job-1` showing **AI Best Worker Matches (99% match)**, and open `/chat` showing text, compressed site photo, and voice-note support.

---

## 1:55 – 3:00 | Minute 3: Trust, Safety, Admin Moderation & Measurable Impact
1. **Live QR Authenticity Check (`/scan`)**:
   - Open `/scan`, verify `KS-MH-26-A7K2P9` → shows `LIVE STATUS: VALID & VERIFIED` with Bharosa Score `96/100`.
2. **Dual-Confirmed Review & Admin Moderation (`/reviews`, `/admin`)**:
   - Show `/reviews` explaining that **only dual-confirmed completions** generate Bharosa points and unlock 5-dimension reviews (preventing fake ratings).
   - Switch to **Admin: Kartik** at `/auth` → open `/admin` to approve a masked Level-2 ID (`XXXX-XXXX-7391`, never storing full Aadhaar) and moderate a non-payment report.
3. **Safety & Public Impact (`/safety`, `/impact`)**:
   - Briefly show `/safety` (Fair Wage Benchmark Checker + Emergency SOS `112` + trade PPE checklist) and finish on `/impact` displaying **55+ workers onboarded, 8 cities, 12 trades, +wage uplift, and language split**.
