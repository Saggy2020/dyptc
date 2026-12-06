# Accessibility Statement & WCAG 2.2 AA Conformance — KAAM-SETU

KAAM-SETU is engineered for equitable access across India’s skilled workforce, including first-time smartphone users, low-literacy tradespeople, keyboard/screen-reader users, and low-bandwidth 2G/3G devices.

## Standards & Conformance Target

- **Target Standard**: WCAG 2.2 Level AA
- **Static Analysis**: `eslint-plugin-jsx-a11y` (`recommended` ruleset enforced with zero warnings)
- **Automated Runtime Auditing**: `@axe-core/playwright` across public pages, High Contrast + Large Text states, and mobile viewport reflow (`320px` and `390px`).

## Implemented Accessibility Controls

1. **Landmarks & Skip Navigation**
   - Consistent `<header role="banner">`, primary/mobile `<nav>` landmarks (`aria-current="page"` on active items), `<main id="main-content" tabIndex={-1}>`, and `<footer role="contentinfo">`.
   - Keyboard-focusable `"Skip to main content"` anchor appears first in tab order across every page.
   - Single `<h1>` per route with logical heading hierarchy (`<h2>`, `<h3>`).

2. **Color Contrast & Readability**
   - Brand saffron primary token (`hsl(19 92% 38%)` `#BA4508`) verified ≥ 5.4:1 against white cards/buttons.
   - Deep emerald verified badges (`bg-emerald-700 text-white` / dark ink on tinted containers) maintain WCAG AA contrast.
   - User toggles in the top header & `/settings`:
     - **High Contrast Mode** (`html.high-contrast` overrides tokens to `#000`/`#FFF` with gold focus rings).
     - **Large Text Scale** (`html.text-scale-lg` increases base scale for legibility).
     - **Low-Data Mode** (suppresses non-essential media bandwidth).
   - Native CSS support for `@media (prefers-reduced-motion: reduce)` and `@media (prefers-contrast: more)`.

3. **Keyboard & Touch Target Ergonomics**
   - Interactive header links, icon buttons, navigation tabs, and review star controls sized at a minimum of `44×44px` (`min-h-[44px] min-w-[44px]`).
   - High-visibility `:focus-visible` focus rings across all controls.
   - Accessible `role="tablist"` / `role="tab"` / `role="tabpanel"` workflow tabs on the landing page.
   - Accessible `role="radiogroup"` / `role="radio"` multi-dimensional rating buttons on `/reviews`.
   - Companion keyboard-accessible worker directory list rendered below OpenStreetMap pins in `/discover` Map View.
   - Modals (Radix UI Dialog) enforce focus trapping and `Escape` key dismissal.

4. **Forms, Live Regions & Media**
   - Explicit `<Label htmlFor>` associations and `aria-label` attributes on all icon-only controls (`Add skill`, `Add specialisation`, `Add tool`, quick-action links).
   - `aria-invalid`, `aria-describedby`, and `role="alert"` / `aria-live="polite"` error and status announcements across forms.
   - Dynamic `<html lang="en | hi | mr">` matching active UI locale, with inline Devanagari script labels.
   - `<track kind="captions">` elements on video/audio previews and descriptive alt text on worker avatars and before/after portfolios.

5. **Responsive Reflow (320px+)**
   - Verified with Playwright viewport checks at `320px` and `390px` widths with `scrollWidth <= clientWidth + 2`.

## Verification Command

```bash
npm run lint
npm run build
npx playwright test
```
