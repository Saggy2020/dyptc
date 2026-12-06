# KAAM-SETU — Hackathon Pitch Outline, Known Limitations & Roadmap

## 1. Pitch Outline

### Problem
Over 450 million informal & skilled workers in India (masons, electricians, plumbers, carpenters, painters, welders) remain **digitally invisible**. Their skills and years of experience exist only as verbal word-of-mouth at local labour nakas. Meanwhile, homeowners and contractors struggle to verify skill quality, compare workers fairly, or avoid fake profiles.

### Solution
**KAAM-SETU** is not another gig-booking middleman — it is a **digital professional identity + verifiable work portfolio + fair hiring ecosystem**:
- Every worker gets a portable `KS-<STATE>-<YY>-<6CHAR>` Digital ID, scannable QR card, and downloadable A6 PDF ID & Work Experience Certificates.
- Workers showcase **Before/After photo/video portfolios** checked for duplicate hashes and EXIF metadata.
- Trust is anchored by our transparent **Bharosa Score (0–100)** and **dual-confirmed job completions** (both sides confirm before reviews/points unlock).

### Innovation
1. **Voice-First Multilingual Onboarding & Search**: Low-literacy workers speak in Hindi/Marathi; Gemini structures profiles and reads confirmations aloud.
2. **Anti-Forgery & Anti-Fake-Review Architecture**: Live QR status checks (`valid` vs `suspended`), SHA-256 media deduplication, masked last-4 Aadhaar storage, and dual-confirmed reviews.
3. **Contractor AI Team Builder & Fair-Wage Safety Tools**: Converts `"2-BHK renovation"` into a multi-trade crew + local ranked workers, while safeguarding workers with city wage benchmarks, PPE checklists, and SOS emergency triggers.

### Practical Feasibility
- Built on standard, low-cost cloud infrastructure (**Next.js App Router, Vercel, Supabase Postgres + RLS, Google Gemini Flash, OpenStreetMap/Leaflet** — zero paid map keys).
- Mobile-first PWA with client-side image compression and Low-Data Mode designed for budget Android phones on patchy 3G/4G.

### Measurable Impact Metrics (Tracked Live on `/impact`)
- Workers onboarded & verified (`Level 2 / Level 3` share)
- Average time-to-shortlist (`~18 mins`) & time-to-hire (`~3.4 hrs`)
- Wage transparency uplift (`+15%+` vs unorganized naka undercutting)
- Verifiable Work Experience Certificates generated for formal credit/welfare access

---

## 2. Known Limitations & Mocked Integrations (Hackathon Scope)

| Area | Current Implementation | Production Upgrade Path |
| --- | --- | --- |
| **Aadhaar eKYC / DigiLocker** | Stores only masked last-4 digits (`XXXX-XXXX-1234`) & routes to Admin queue (`manual_admin_mock_digilocker`). Full 12-digit Aadhaar is explicitly rejected. | Integrate licensed DigiLocker / UIDAI eKYC ASA API via OAuth consent. |
| **SMS & WhatsApp Gateway** | OTP verification uses mock OTP `123456` in Demo Mode (`SMS_PROVIDER=mock`); WhatsApp sharing uses `wa.me` deep links; notification toggles simulate SMS/WhatsApp. | Connect MSG91 / Twilio / Supabase Phone Auth + WhatsApp Cloud API templates via background worker queue. |
| **Demo Mode Persistence** | When Supabase keys are unset, runtime mutations persist in server memory (`globalThis.__kaamsetuDemoStore`) seeded from 55 workers & 18 jobs. Server restarts reset runtime edits. | Provide `NEXT_PUBLIC_SUPABASE_URL` & `ANON_KEY`, run `supabase/migrations/0001..0004`, and execute `npm run seed`. |
| **Gemini AI Keys** | Without `GEMINI_API_KEY`, all 7 AI endpoints seamlessly fall back to deterministic multilingual NLP & heuristic templates so demos never fail. | Set `GEMINI_API_KEY` in server env for live multimodal Vision, Audio, and LLM generation. |
| **Image Authenticity** | Client/server SHA-256 duplicate detection + JPEG EXIF `0xFFE1` header inspection. | Add perceptual hashing (pHash) + reverse-image web check + server-side ClamAV scan in storage pipeline. |

---

## 3. Post-Hackathon Roadmap
1. **Month 1–2**: District pilot across Pune & Pimpri-Chinchwad labour nakas with NGO/ITI partners; enable live MSG91 SMS + WhatsApp bot notifications.
2. **Month 3–4**: Official DigiLocker & e-Shram API integration + BOCW welfare board certificate format alignment.
3. **Month 5–6**: Regional expansion to Tamil, Telugu, Kannada, Bengali, and Gujarati (`src/i18n/config.ts`) + micro-insurance & tool-financing partnerships using Bharosa Score.
