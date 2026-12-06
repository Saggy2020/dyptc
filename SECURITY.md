# Security Policy — KAAM-SETU

KAAM-SETU prioritizes worker privacy, India's Digital Personal Data Protection (DPDP) Act principles, and defense-in-depth across every API route, media upload, and client view.

## Supported Scope

- Latest deployment (`https://dyptc.vercel.app`) and current repository branch.
- Core platform APIs (`/api/**`), session/auth flows, portfolio uploads, AI assistant fallbacks, and Supabase Row Level Security (RLS) migrations.

## Reporting a Vulnerability

Please report suspected security or privacy vulnerabilities responsibly:

- **Email**: `security@kaamsetu.in`
- **RFC 9116 metadata**: `/.well-known/security.txt`
- Please include steps to reproduce, affected route/component, and potential impact. Do not publicly disclose exploitable details until a fix is released.

## Key Security Controls Implemented

1. **Strict Server Validation**: Every JSON request body and query payload is validated on the server with strict Zod schemas (`.strict()` rejecting unknown keys) via `parseStrictBody` / `parseJsonBody`.
2. **Production Demo-Mode Guard**: Fixed OTP (`123456`) and `/api/auth/demo-switch` are strictly gated behind `isDemoMode()` and cannot be activated in `NODE_ENV=production` unless `NEXT_PUBLIC_DEMO_MODE=true`. Non-demo production deployments fail closed if `SESSION_SECRET` (< 32 chars) or Supabase auth is not configured.
3. **Authentication, Ownership & IDOR Prevention**: Protected routes verify signed `HMAC-SHA256` HTTP-only cookies and enforce resource ownership (`poster_user_id`, `worker_profile_id`, sender/recipient matching) plus `admin` role checks.
4. **Brute-Force & Abuse Rate Limiting**: OTP verification enforces progressive brute-force lockout (5 consecutive failed attempts lock the target for 15 minutes); search, OTP send, endorsements, reviews, uploads, reports, and AI endpoints enforce per-IP/user sliding-window limits.
5. **Upload Hardening & EXIF Privacy**: Media uploads restrict MIME types (`image/jpeg`, `image/png`, `image/webp`, `video/mp4`, `video/webm`), verify binary magic bytes, enforce byte limits, strip JPEG `APP1` EXIF/GPS & `COM` metadata before storage, and randomize filenames via `crypto.getRandomValues`.
6. **PII & DPDP Protection**: Full 12-digit Aadhaar numbers are rejected globally across text inputs and never stored. Phone numbers stay masked unless public opt-in or confirmed active job consent (`canViewWorkerPhone`). Users can export or erase all personal data via `/api/account/export` and `/api/account/delete`.
7. **HTTP Security Headers**: Configured in `next.config.ts` and `vercel.json` (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`).
8. **AI Prompt Injection Guard**: User prompts passed to Gemini are cleaned via `sanitizeUserPromptInput`, delimited in `<user_input>` tags, and outputs are validated against strict Zod schemas with deterministic offline fallbacks.
