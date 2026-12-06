# Contributing to KAAM-SETU

Thank you for helping improve KAAM-SETU! Follow these engineering standards to keep the platform safe, accessible, and fast across Indian mobile networks.

## 1. Local Setup

```powershell
npm install
npm run dev
```

Copy `.env.example` to `.env.local` before making backend or AI changes. Keep secrets (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`) out of commits and client components.

## 2. Engineering Standards

- **Strict TypeScript**: `strict: true` and `noUncheckedIndexedAccess: true` are enforced. Zero `any` and zero `@ts-ignore` exceptions without an explicit rationale comment.
- **Zero-Warning Linting & Accessibility**: `eslint.config.mjs` enforces `next/core-web-vitals`, `@typescript-eslint`, `jsx-a11y/recommended`, and `import/order`. Every interactive control must have an accessible name and associated label.
- **Validation & Security**: All API inputs and query parameters must be validated with `.strict()` Zod schemas (`src/schemas/`). Never trust client-supplied filenames, full Aadhaar numbers (12-digit inputs are rejected), or raw HTML strings.
- **i18n Parity**: Adding any translation key in `src/messages/en.json` requires matching keys in `hi.json` and `mr.json` (enforced automatically by `tests/unit/i18n-parity.test.ts`).
- **Pre-commit & Commit Conventions**:
  - Formatting follows `.prettierrc` (`singleQuote: true`, `semi: true`, `printWidth: 100`).
  - Commit messages follow Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`) per `commitlint.config.cjs`.
  - Git hook configs are provided in `.husky/pre-commit` and `.husky/commit-msg`.

## 3. Required Quality Checks Before Submitting Changes

```powershell
npm run lint
npx tsc --noEmit
npm run build        # Runs vitest >= 85% coverage thresholds + Next.js production build
npm run test:e2e     # Runs Playwright end-to-end journeys + @axe-core/playwright WCAG checks
```

See [TESTING.md](TESTING.md) and [ARCHITECTURE.md](ARCHITECTURE.md) for testing boundaries and module layout.
