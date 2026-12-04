# Mooko mobile review — 2026-12-04 (step 6)

Viewport 360 × 780, touch, DPR 2. Production build on :3100, staging data.
37 routes: 14 guest, 12 owner dashboard, 11 Super Admin.

## Results

| Check                          | Before                    | After        |
| ------------------------------ | ------------------------- | ------------ |
| Horizontal overflow at 360px   | 0 pages                   | 0 pages      |
| Layout shift (CLS, per page)   | ≤ 0.001                   | ≤ 0.001      |
| Tap targets under 44 × 44      | 313 across 32 pages       | 0            |
| Page load (networkidle, local) | 0.6–2.6 s (cold: 5.2 s)   | same         |

### Tap targets: what changed

- **New `hit-target` utility** (`globals.css`): an invisible `::after` that makes the touch area at
  least 44 × 44 around a smaller control, with no layout change (Apple HIG / WCAG 2.5.5 technique).
  Paired with `relative` so `absolute` positioning can still override it.
- **Primitives:** `Button` (every size), `SelectTrigger`, `Switch` and `Checkbox` now use it. That
  fixed most findings in one place (icon buttons were 32–40 px, selects 36 px, switches 32 × 18).
- **Chips, tabs and filters** (dashboard profile tabs, analytics range, feedback filters, admin
  status filters, menu category chips, marketing section nav): `min-h-10` → `min-h-11`.
- **Inputs:** analytics date pickers, admin search, menu search, preview URL: `h-10` → `h-11`.
  The profile web-address field is now a `<label>`, so the whole 44px box focuses the input.
- **One-off links:** logo/home links (marketing, auth, dashboard, admin), "View analytics",
  "All subscriptions"/"All restaurants", plan/menu/branch counts on the dashboard, "Powered by
  Mooko", footer links, stat-tile "What is…?" info buttons, feedback rating rows, admin restaurant
  and audit-log links, the sign-up terms checkbox.

How it's measured: every visible link, button, input, select, switch, checkbox and tab, using its
own box or its `::after` touch area, whichever is larger. Links inside running text are excluded
(the WCAG inline exception), as are controls inside a label row of 44 px or more.

## Lighthouse (mobile, median of 3 runs, simulated throttling)

| Page               | Perf before | Perf after | A11y      | Best practices | SEO       | JS (KB)   |
| ------------------ | ----------- | ---------- | --------- | -------------- | --------- | --------- |
| `/`                | 89          | 88         | 96 → 100  | 96 → 100       | 100 → 100 | 233 → 209 |
| `/b/e2e-cafe`      | 85          | 84         | 100 → 100 | 96 → 100       | 91 → 91   | 245 → 218 |
| `/b/e2e-cafe/menu` | 0 (no LCP)  | 93         | 96 → 100  | 96 → 100       | 91 → 91   | 245 → 219 |
| `/register`        | 91          | 92         | 100 → 100 | 96 → 100       | 100 → 100 | 217 → 201 |
| `/b/mooko` (new)   | —           | 91         | 100       | 100            | 100       | 189       |
| `/pricing` (new)   | —           | 90         | 98 → 100* | 100            | 100       | 209       |

"Before" is the HEAD `1522846` baseline build. Performance moves ±2 between runs, so 88 vs 89
is noise. *`/pricing` lost 2 points for heading order (h1 → h3). Fixed with a visually hidden h2; re-measured: 100.

**SEO 91 on restaurant pages** is a known artifact: Next.js streams `<meta name="description">`
into the body for normal browsers. Link-preview bots get it in `<head>`. Not a real defect.

## Open

- **LCP 3.2–4.0 s under mobile throttling.** The LCP element is text (hero intro paragraph), not an
  image; 3.2–3.5 s of it is render delay with 4× CPU throttling, plus 120–310 ms of render-blocking
  CSS. Candidates to try with measurement: inline critical CSS, lighter hero animation,
  fewer client components above the fold. Not a quick fix; left for a dedicated pass.
- **First load of a restaurant page was 5.2 s** on a cold cache (then ~1 s). Cache warm-up on
  deploy, or a lower `revalidate`, would hide it from the first guest.
