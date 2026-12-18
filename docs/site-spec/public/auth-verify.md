# Enter your code (sign-in step 2)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/auth/verify` | public | complete | 2026-12-18 | all V2 flags on (port 3100) | anonymous |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/auth/verify/page.tsx` | code |
| Layout | `src/components/auth-shell.tsx` `AuthShell`: below 1024px one centred column (logo link → `/`, "Back to site", optional step bar, h1, intro, form, footer line); from 1024px (`lg`) a lime aside on the left (5:6 grid; 655px wide at 1440) with the wordmark, tagline "One tap. Everything connected.", the ticked points and "Made for cafés and restaurants in Pakistan.", and the logo link moves into it (`auth-shell.tsx:28-81`). The ticked points are therefore not shown below 1024px. | code |
| Who can open it | anyone with the `mooko_pending_login` cookie; without it the page redirects to `/login` (`page.tsx:37-39`; browser state no-pending-cookie) | code, browser |
| Redirects out | correct code → the pending `next` (default `/dashboard`; `/onboarding` after registration) | code `features/auth/actions.ts:88` |
| Companion handler | `/auth/callback` (emailed link): PKCE `?code=` or `?token_hash=&type=`; success → `next`, failure → `/login?error=link` (`src/app/auth/callback/route.ts:14-38`); documented in `auth-callback.md` | code |
| Title | "Enter your code · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Take the 6-digit code from the email and start the session. Primary action: "Sign in".

|  |  |
|---|---|
| Arrives from | `/login` or `/register` after a code is requested |
| Exits | `next` path on success, `/login` ("request a new code") |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| Mooko home | / | main |  |
| Back to site | / | main |  |
| request a new code | /login | main |  |

## 3. Layout

`AuthShell` (see Identity): h1 "Check your email", intro naming the address ("If <email> has a Mooko account, we sent it a sign-in code.", streamed with a pulse placeholder), a large centred code field (two ticked points in the aside from 1024px), footer "Didn't get it? Check spam, or request a new code."

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 844px | none | none | [default-320.webp](../screenshots/public/auth-verify/default-320.webp) |
| 390px | 844px | none | none | [default-390.webp](../screenshots/public/auth-verify/default-390.webp) |
| 768px | 1024px | none | none | [default-768.webp](../screenshots/public/auth-verify/default-768.webp) |
| 1440px | 900px | none | none | [default-1440.webp](../screenshots/public/auth-verify/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| main @0/844 | main @0/900 |
|  | aside @0/900 |

Text visible at 320 but not 1440: none.

Text visible at 1440 but not 320: "One tap.", "Everything", "connected.", "Sign in with an email code, no password", "Each code works only once", "Made for cafés and restaurants in Pakistan.".

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | Back to site Check your email If sana@la | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×844 |
| main | Back to site Check your email If sana@la | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×844 |
| h1 | Check your email | Plus Jakarta Sans 34px/35.7px 800 ls -1.36px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×36 |
| bodyText | If sana@lantern-lane.test has a Mooko ac | Inter 16px/26px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×52 |
| mutedText | If sana@lantern-lane.test has a Mooko ac | Inter 16px/26px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×52 |
| primaryButton | Sign in | Inter 16px/24px 600 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 0px 24px | none | 350×48 |
| textLink | request a new code | Inter 15px/22.5px 600 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 6px | 0px | none | 311×42 |
| input | 000000 | Plus Jakarta Sans 28px/42px 400 ls 12.6px | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #111111 (brand black / --foreground) | 16px | 4px 12px | #111111 @0.5 0px 0px 0px 3px, rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 350×64 |
| label | Sign-in code | Inter 15px/15px 500 (1440: 14px/14px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×15 |

Icons (lucide, rendered size, count at 390): arrow-left 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-white-static.svg |  | 0x0 | "Mooko" | lazy |
| img | /logo/logo.svg | 512x146 | 84x24 | "Mooko" | lazy |

Motion at 390 (computed after load): no running CSS animations. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (2); color, background-color, border-color, outline-color, text-d 0.15s cubic-bezier(0.4, 0, 0.2, 1) (2); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**main**

- Back to site
- Check your email
- If sana@lantern-lane.test has a Mooko account, we sent it a sign-in code.
- Sign-in code
- Sign in
- Didn't get it? Check spam, or request a new code.

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Sign in to Mooko
- Enter your work email. We'll send a one-time code, no password needed.
- Work email
- Continue with email
- New to Mooko?
- Register your restaurant
- Menu, codes and feedback in one place
- Analytics over 7, 30 or 90 days
- Your team, each with the right access
- That code is invalid or has expired.
- Enter the code from your email.

**aria-labels**: `a: Mooko home`, `a: Mooko home`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko"

**Placeholders**: code: 000000

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Mooko home | link | main | always | navigates to `/` | 84×24 | 124×48 |
| Back to site | link | main | always | navigates to `/` | 116×44 | 116×44 |
| code | input (text) | main | always |  | 350×64 | 400×64 |
| Sign in | button | main | always | submits `verifyLoginCode` | 350×48 | 400×48 |
| request a new code | link | main | always | → `/login` | 311×42 | 142×19 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

Form `src/features/auth/components/verify-form.tsx`, action `verifyLoginCode` (`features/auth/actions.ts:60-89`).

| Field | Type | Required | Rule and message | Mask / autofill | Where |
|---|---|---|---|---|---|
| `code` "Sign-in code", placeholder "000000" | text, `inputMode=numeric`, `pattern=[0-9]*`, `maxLength=10`, autofocus | yes | trimmed, 6-10 digits: "Enter the code from your email." | `autocomplete=one-time-code`; 28px heading font, letter-spacing 0.45em, centred | server Zod (`schemas.ts:19-22`) |

Messages: "Your sign-in request expired. Please request a new code." (cookie gone after 10 min), "Too many attempts. Please request a new code in a few minutes." (10 per 15 min per email), "That code is invalid or has expired." (any Supabase error, including a reused code). Local Supabase sends 6 digits and codes expire after 3,600 s (03-auth-and-roles.md).

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /auth/verify | Check your email | [default-320.webp](../screenshots/public/auth-verify/default-320.webp), [default-390.webp](../screenshots/public/auth-verify/default-390.webp), [default-768.webp](../screenshots/public/auth-verify/default-768.webp), [default-1440.webp](../screenshots/public/auth-verify/default-1440.webp) |
| no-pending-cookie | 390, 1440 | 200 /login | Sign in to Mooko | [no-pending-cookie-390.webp](../screenshots/public/auth-verify/no-pending-cookie-390.webp), [no-pending-cookie-1440.webp](../screenshots/public/auth-verify/no-pending-cookie-1440.webp) |
| wrong-code | 390, 1440 | 200 /auth/verify (/auth/verify) | Check your email | [wrong-code-390.webp](../screenshots/public/auth-verify/wrong-code-390.webp), [wrong-code-1440.webp](../screenshots/public/auth-verify/wrong-code-1440.webp) |
| bad-format | 390, 1440 | 200 /auth/verify (/auth/verify) | Check your email | [bad-format-390.webp](../screenshots/public/auth-verify/bad-format-390.webp), [bad-format-1440.webp](../screenshots/public/auth-verify/bad-format-1440.webp) |

| State | What shows | Source |
|---|---|---|
| loading | Root `src/app/loading.tsx`: `/logo/loader.svg` 80px centred, sr-only "Loading" (route transitions only) | code |
| empty / one item / full | not applicable: no list data | code |
| error | Root `src/app/error.tsx` → `RouteError`; root layout failure → `global-error.tsx` "Something went wrong" / "Mooko couldn't load. Check your connection and try again." with "Try again" and "Homepage" (not rendered: no way to make it fail without changing code) | code |
| offline | Not stored by the service worker; navigation offline shows `/offline` (see offline.md, served-by-worker state) | code `public/sw.js:167-168`, browser |
| no permission / trial ended / suspended | not applicable: public page, no account state | code |
| code reused or expired | "That code is invalid or has expired." (state wrong-code shows the same message for a wrong code) | code, browser |

## 9. Data in

not applicable (static page; no queries)

## 10. Data out and side effects

`supabase.auth.verifyOtp({ email, token, type: "email" })` sets the `sb-<ref>-auth-token` session cookies; `activatePendingInvites` turns invited memberships active (`features/auth/invites.ts`); the pending cookie is deleted; redirect to `next`.

## 11. Roles

Anyone holding the pending cookie. Hidden counter-staff accounts never reach this page (their email ends in `.invalid`, refused by `emailSchema`).

## 12. Accessibility

Heading order (390): h1 "Check your email".

Landmarks: main.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | button | Sign in | shadow #111111 @0.5 0px 0px 0px 3px, |
| 2 | a | request a new code | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 14px / 600 | Back to site | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | If sana@lantern-lane.test has a Mooko account, we | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | Didn't get it? Check spam, or request a new code. | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 34px / 800 | Check your email | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 16px / 600 | sana@lantern-lane.test | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 500 | Sign-in code | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 600 | request a new code | 1 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 16px / 600 | Sign in | 1 |

Controls under 44px in either dimension at 390: "Mooko home" 84×24, "request a new code" 311×42 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 176 ms on p "Didn't get it? Check spam, or request a new code."; 1440px 236 ms on p "One tap. Everything connected.".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 159uqo7mb-fgu.js 43, 0sr43olfo6l6t.js 35, 3s8rtw_40qwpw.js 31, 3gd202kmygwbk.js 27, 02z0i5u8d6k87.js 25.

## 14. Tests

`tests/e2e/foundation.spec.ts` ("verify page without a pending login goes back to login"), `tests/unit/mailer.test.ts` (callback link format). Not covered: verify rate limit, reused codes.

## 15. Known issues and open questions

- The page shows the typed address in the intro even for addresses with no account (worded "If … has a Mooko account"), so nothing leaks, but a typo is only visible here.
