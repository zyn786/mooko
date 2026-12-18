# Sign in

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/login` | public | complete | 2026-12-18 | all V2 flags on (port 3100) | anonymous |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/login/page.tsx` | code |
| Layout | `src/components/auth-shell.tsx` `AuthShell`: below 1024px one centred column (logo link → `/`, "Back to site", optional step bar, h1, intro, form, footer line); from 1024px (`lg`) a lime aside on the left (5:6 grid; 655px wide at 1440) with the wordmark, tagline "One tap. Everything connected.", the ticked points and "Made for cafés and restaurants in Pakistan.", and the logo link moves into it (`auth-shell.tsx:28-81`). The ticked points are therefore not shown below 1024px. | code |
| Who can open it | anyone; signed-in users are not redirected away | code |
| Redirects in | `/forgot-password` → `/login` (`next.config.ts`, browser: final URL `/login`); every protected page → `/login?next=<path>` (307); `/auth/callback` failure → `/login?error=link`; `/auth/verify` without a pending cookie → `/login` | code, browser |
| Redirects out | valid email → `/auth/verify` | code `features/auth/actions.ts:55-56`, browser state code-sent |
| Title | "Sign in · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Ask for an owner or manager email and send a one-time code. Primary action: "Continue with email".

|  |  |
|---|---|
| Arrives from | header "Sign in", protected-page guards, the installed app, `/unavailable` ("Sign in to bring it back") |
| Exits | `/auth/verify`, `/register`, `/` (logo) |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| Mooko home | / | main |  |
| Back to site | / | main |  |
| Register your restaurant | /register | main |  |

## 3. Layout

`AuthShell` (see Identity): h1 "Sign in to Mooko", intro, optional link error, the form, footer "New to Mooko? Register your restaurant"; three ticked points in the aside from 1024px.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 844px | none | none | [default-320.webp](../screenshots/public/login/default-320.webp) |
| 390px | 844px | none | none | [default-390.webp](../screenshots/public/login/default-390.webp) |
| 768px | 1024px | none | none | [default-768.webp](../screenshots/public/login/default-768.webp) |
| 1440px | 900px | none | none | [default-1440.webp](../screenshots/public/login/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| main @0/844 | main @0/900 |
|  | aside @0/900 |

Text visible at 320 but not 1440: none.

Text visible at 1440 but not 320: "One tap.", "Everything", "connected.", "Menu, codes and feedback in one place", "Analytics over 7, 30 or 90 days", "Your team, each with the right access", "Made for cafés and restaurants in Pakistan.".

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | Back to site Sign in to Mooko Enter your | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×844 |
| main | Back to site Sign in to Mooko Enter your | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×844 |
| h1 | Sign in to Mooko | Plus Jakarta Sans 34px/35.7px 800 ls -1.36px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×36 |
| bodyText | Enter your work email. We'll send a one- | Inter 16px/26px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×52 |
| mutedText | Enter your work email. We'll send a one- | Inter 16px/26px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×52 |
| primaryButton | Continue with email | Inter 16px/24px 600 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 0px 24px | none | 350×48 |
| textLink | Register your restaurant | Inter 15px/22.5px 600 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 6px | 0px | none | 175×19 |
| input | you@restaurant.com | Inter 16px/24px 400 (1440: 14px/21px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #D4D4CE (--input) | 12px | 4px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 350×48 |
| label | Work email | Inter 15px/15px 500 (1440: 14px/14px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×15 |

Icons (lucide, rendered size, count at 390): arrow-left 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-white-static.svg |  | 0x0 | "Mooko" | lazy |
| img | /logo/logo.svg | 512x146 | 84x24 | "Mooko" | lazy |

Motion at 390 (computed after load): no running CSS animations. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (1); color, background-color, border-color, outline-color, text-d 0.15s cubic-bezier(0.4, 0, 0.2, 1) (2); box-shadow 0.2s cubic-bezier(0.4, 0, 0.2, 1) (1); transform, translate, scale, rotate 0.3s cubic-bezier(0.4, 0, 0.2, 1) (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**main**

- Back to site
- Sign in to Mooko
- Enter your work email. We'll send a one-time code, no password needed.
- Work email
- Continue with email
- New to Mooko? Register your restaurant

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- That sign-in link is invalid or has expired. Request a new code below.
- Enter a valid email address.
- Check your email
- If
- nobody@lantern-lane.test
- has a Mooko account, we sent it a sign-in code.
- Sign-in code
- Sign in
- Didn't get it? Check spam, or
- request a new code
- Sign in with an email code, no password
- Each code works only once

**aria-labels**: `a: Mooko home`, `a: Mooko home`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko"

**Placeholders**: email: you@restaurant.com

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Mooko home | link | main | always | → `/` | 84×24 | 124×48 |
| Back to site | link | main | always | navigates to `/` | 116×44 | 116×44 |
| email | input (email) | main | always |  | 350×48 | 400×48 |
| Continue with email | button | main | always | submits `requestLoginCode` | 350×48 | 400×48 |
| Register your restaurant | link | main | always | navigates to `/register` | 175×19 | 175×19 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

Form `src/features/auth/components/login-form.tsx`, server action `requestLoginCode` (`src/features/auth/actions.ts:16-57`).

| Field | Type | Required | Rule and message | Autofill | Where |
|---|---|---|---|---|---|
| `email` "Work email", placeholder "you@restaurant.com" | email, `autoCapitalize=none`, no spellcheck | yes (`required`, but the form is `noValidate`) | `emailSchema`: trimmed, lower-cased, ≤254 "Email is too long.", valid and not `.invalid` "Enter a valid email address." | email | server Zod (`features/auth/schemas.ts:3-11`) |
| `next` | hidden | no | copied from `?next=` after hydration (`login-form.tsx:22-25`), ≤512, cleaned by `safeNextPath` (same-origin path only, default `/dashboard`; `src/lib/navigation.ts:6-20`) | — | client + server |

Messages: "Too many attempts. Please wait a few minutes and try again." (10 per 15 min per IP, 5 per 15 min per email), "Too many emails sent. Please wait a minute and try again.", "We couldn't send the code right now. Please try again.". `?error=link` shows "That sign-in link is invalid or has expired. Request a new code below." (`page.tsx:36-40`). Unknown emails are treated as success (`actions.ts:44-47`): the page moves to `/auth/verify` either way (browser state code-sent used an invented address with no account; no email was sent).

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /login | Sign in to Mooko | [default-320.webp](../screenshots/public/login/default-320.webp), [default-390.webp](../screenshots/public/login/default-390.webp), [default-768.webp](../screenshots/public/login/default-768.webp), [default-1440.webp](../screenshots/public/login/default-1440.webp) |
| link-error | 390, 1440 | 200 /login?error=link | Sign in to Mooko | [link-error-390.webp](../screenshots/public/login/link-error-390.webp), [link-error-1440.webp](../screenshots/public/login/link-error-1440.webp) |
| invalid-email | 390, 1440 | 200 /login (/login) | Sign in to Mooko | [invalid-email-390.webp](../screenshots/public/login/invalid-email-390.webp), [invalid-email-1440.webp](../screenshots/public/login/invalid-email-1440.webp) |
| empty | 390, 1440 | 200 /login (/login) | Sign in to Mooko | [empty-390.webp](../screenshots/public/login/empty-390.webp), [empty-1440.webp](../screenshots/public/login/empty-1440.webp) |
| code-sent | 390, 1440 | 200 /auth/verify (/auth/verify) | Check your email | [code-sent-390.webp](../screenshots/public/login/code-sent-390.webp), [code-sent-1440.webp](../screenshots/public/login/code-sent-1440.webp) |
| forgot-password-redirect | 390, 1440 | 200 /login | Sign in to Mooko | [forgot-password-redirect-390.webp](../screenshots/public/login/forgot-password-redirect-390.webp), [forgot-password-redirect-1440.webp](../screenshots/public/login/forgot-password-redirect-1440.webp) |

| State | What shows | Source |
|---|---|---|
| loading | Root `src/app/loading.tsx`: `/logo/loader.svg` 80px centred, sr-only "Loading" (route transitions only) | code |
| empty / one item / full | not applicable: no list data | code |
| error | Root `src/app/error.tsx` → `RouteError`; root layout failure → `global-error.tsx` "Something went wrong" / "Mooko couldn't load. Check your connection and try again." with "Try again" and "Homepage" (not rendered: no way to make it fail without changing code) | code |
| offline | Not stored by the service worker; navigation offline shows `/offline` (see offline.md, served-by-worker state) | code `public/sw.js:167-168`, browser |
| no permission / trial ended / suspended | not applicable: public page, no account state | code |
| expired or reused emailed link | `/auth/callback` fails → `/login?error=link` with the message above (state link-error) | code, browser |

## 9. Data in

not applicable (static page; no queries)

## 10. Data out and side effects

`requestLoginCode`: rate-limit rows; `supabase.auth.signInWithOtp({ shouldCreateUser: false, emailRedirectTo: /auth/callback?next=<next> })` (Supabase sends the sign-in email); sets `mooko_pending_login` (httpOnly, sameSite lax, 10 min, JSON email + next; `features/auth/pending.ts:6-7, 24-31`); redirects to `/auth/verify`.

## 11. Roles

Everyone sees the same page; there is no role check.

## 12. Accessibility

Heading order (390): h1 "Sign in to Mooko".

Landmarks: main.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Mooko home | outline 1px #111111 @0.5 |
| 2 | a | Back to site | outline 2px #111111 |
| 3 | input | email | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 4 | button | Continue with email | shadow #111111 @0.5 0px 0px 0px 3px, |
| 5 | a | Register your restaurant | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 14px / 600 | Back to site | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Enter your work email. We'll send a one-time code, | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | New to Mooko? Register your restaurant | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 34px / 800 | Sign in to Mooko | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 500 | Work email | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 600 | Register your restaurant | 1 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 16px / 600 | Continue with email | 1 |

Controls under 44px in either dimension at 390: "Mooko home" 84×24, "Register your restaurant" 175×19 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 232 ms on p "Enter your work email. We'll send a one-time code, no passwo"; 1440px 248 ms on p "One tap. Everything connected.".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 159uqo7mb-fgu.js 43, 0sr43olfo6l6t.js 35, 3s8rtw_40qwpw.js 31, 3gd202kmygwbk.js 27, 36iqzvxb4eamb.js 26.

## 14. Tests

`tests/e2e/foundation.spec.ts` (forgot-password redirect, protected routes → login with safe next, no account enumeration, server-side email validation), `tests/unit/navigation.test.ts` (`safeNextPath`), `responsive.spec.ts`. Not covered: rate-limit messages.

## 15. Known issues and open questions

- "Register your restaurant" in the footer line measures 175×19 at 390 (text link, no 44px tap area).
- Signed-in owners who open `/login` see the form again instead of being sent to `/dashboard` (code: no session check on the page).
