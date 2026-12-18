# Register (step 1 of 2)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/register` | public | complete | 2026-12-18 | all V2 flags on (port 3100) | anonymous |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/register/page.tsx` | code |
| Layout | `src/components/auth-shell.tsx` `AuthShell`: below 1024px one centred column (logo link → `/`, "Back to site", optional step bar, h1, intro, form, footer line); from 1024px (`lg`) a lime aside on the left (5:6 grid; 655px wide at 1440) with the wordmark, tagline "One tap. Everything connected.", the ticked points and "Made for cafés and restaurants in Pakistan.", and the logo link moves into it (`auth-shell.tsx:28-81`). The ticked points are therefore not shown below 1024px. | code |
| Who can open it | anyone; a signed-in visitor still sees the form | code |
| Metadata | `registerMetadata` (`src/lib/seo/pages.ts:23`), indexable | code |
| Redirects out | success → `/auth/verify` (pending cookie with next `/onboarding`) | code `features/onboarding/actions.ts:77-78` |
| Title | "Register your restaurant · Mooko" | browser |
| Description | "Create your restaurant's digital experience with Mooko. Set up your digital menu, Wi-Fi access, location, Google Reviews and private guest feedback — all in one place." | browser |
| Canonical | https://www.mooko.app/register | browser |
| Robots | none (indexable) | browser |
| Social image | https://www.mooko.app/og/mooko-register.png | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | s-maxage=31536000 | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Create (or reuse) an owner account for an email and send a sign-in code. Primary action: "Continue".

|  |  |
|---|---|
| Arrives from | every "Start free trial" / "Register your restaurant" link |
| Exits | `/auth/verify` (success), `/login` ("Sign in"), `/terms` and `/privacy` in new tabs |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| Mooko home | / | main |  |
| Back to site | / | main |  |
| Terms | /terms | main | new tab |
| Privacy Policy | /privacy | main | new tab |
| Sign in | /login | main |  |

## 3. Layout

`AuthShell` with `step={[1, 2]}`: a "Step 1 of 2" label with a two-segment bar (first segment black), h1 "Register your restaurant", intro, the form, footer line; the aside with three ticked points from 1024px (see Identity).

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 844px | none | none | [default-320.webp](../screenshots/public/register/default-320.webp) |
| 390px | 844px | none | none | [default-390.webp](../screenshots/public/register/default-390.webp) |
| 768px | 1024px | none | none | [default-768.webp](../screenshots/public/register/default-768.webp) |
| 1440px | 900px | none | none | [default-1440.webp](../screenshots/public/register/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| main @0/844 | main @0/900 |
|  | aside @0/900 |

Text visible at 320 but not 1440: none.

Text visible at 1440 but not 320: "One tap.", "Everything", "connected.", "Live today, 30-day free trial", "No credit card, no setup fee", "Sign in with an email code, no password", "Made for cafés and restaurants in Pakistan.".

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | Back to site Step 1 of 2 Register your r | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×844 |
| main | Back to site Step 1 of 2 Register your r | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×844 |
| h1 | Register your restaurant | Plus Jakarta Sans 34px/35.7px 800 ls -1.36px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×71 |
| bodyText | Step 1 of 2 | Inter 13px/19.5px 600 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×20 |
| mutedText | Step 1 of 2 | Inter 13px/19.5px 600 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×20 |
| primaryButton | Continue | Inter 16px/24px 600 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 0px 24px | none | 350×48 |
| textLink | Terms | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 45×19 |
| input |  | Inter 16px/24px 400 (1440: 14px/21px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #D4D4CE (--input) | 12px | 4px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 350×48 |
| checkbox |  | Inter 16px/22px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 20×20 |
| label | Your name | Inter 15px/15px 500 (1440: 14px/14px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×15 |

Icons (lucide, rendered size, count at 390): arrow-left 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-white-static.svg |  | 0x0 | "Mooko" | lazy |
| img | /logo/logo.svg | 512x146 | 84x24 | "Mooko" | lazy |

Motion at 390 (computed after load): no running CSS animations. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (1); color, background-color, border-color, outline-color, text-d 0.15s cubic-bezier(0.4, 0, 0.2, 1) (2); box-shadow 0.2s cubic-bezier(0.4, 0, 0.2, 1) (2); transform, translate, scale, rotate 0.3s cubic-bezier(0.4, 0, 0.2, 1) (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**main**

- Back to site
- Step 1 of 2
- Register your restaurant
- Your page goes live today with a 30-day free trial. No credit card.
- Your name
- Work email
- We'll email you a one-time code. No password needed.
- Leave this empty
- I agree to the Terms and Privacy Policy.
- Continue
- Already have an account? Sign in

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Enter your name.
- Enter a valid email address.
- Please accept the terms to continue.

**aria-labels**: `a: Mooko home`, `a: Mooko home`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko"

**Placeholders**: email: you@restaurant.com

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Mooko home | link | main | always | → `/` | 84×24 | 124×48 |
| Back to site | link | main | always | navigates to `/` | 116×44 | 116×44 |
| fullName | input (text) | main | always |  | 350×48 | 400×48 |
| email | input (email) | main | always |  | 350×48 | 400×48 |
| mk_trap_7f3 | input (text) | main | always |  | 215×24 | 215×24 |
| terms | input (checkbox) | main | always | checkbox `terms` | 20×20 | 20×20 |
| Terms | link | main | always | checkbox `terms` | 45×19 | 42×17 |
| Privacy Policy | link | main | always | navigates to `/privacy` (new tab) | 101×19 | 94×17 |
| Continue | button | main | always | submits `startRegistration` (`features/onboarding/actions.ts:33`) | 350×48 | 400×48 |
| Sign in | link | main | always | navigates to `/login` | 49×19 | 49×19 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

Form `src/features/onboarding/components/register-form.tsx`, schema `registerSchema` (`src/features/onboarding/schemas.ts:7-13`), all validation on the server (`noValidate`).

| Field | Type | Required | Rule and message | Autofill | Where |
|---|---|---|---|---|---|
| `fullName` "Your name" | text | yes | trimmed, 2-120: "Enter your name." / "Name is too long." | name | server Zod |
| `email` "Work email", hint "We'll email you a one-time code. No password needed.", placeholder "you@restaurant.com" | email | yes | `emailSchema` (`features/auth/schemas.ts:3-11`): trimmed, lower-cased, ≤254 "Email is too long.", valid and not `.invalid`: "Enter a valid email address." | email | server Zod |
| `terms` "I agree to the Terms and Privacy Policy." | checkbox | yes | must be "on": "Please accept the terms to continue." | — | server Zod |
| honeypot `website` (rendered name `mk_trap_7f3`) | hidden text | must be empty | filled → same redirect to `/auth/verify`, no account, no email (`actions.ts:37-40`) | — | server |
| Turnstile | widget | only with `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | failure → `CAPTCHA_FAILED` | — | server |

Other messages: "Check the highlighted fields." (shown only when no field error is shown), "Too many attempts. Please wait a few minutes and try again." (5 per hour per IP, plus 5 codes per 15 min per email), "We couldn't start your registration right now. Please try again.", "Too many emails sent. Please wait a minute and try again." (Supabase 429), "We couldn't send the code right now. Please try again.". Typed name and email are echoed back after an error; the checkbox is not (it re-renders unticked).

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /register | Register your restaurant | [default-320.webp](../screenshots/public/register/default-320.webp), [default-390.webp](../screenshots/public/register/default-390.webp), [default-768.webp](../screenshots/public/register/default-768.webp), [default-1440.webp](../screenshots/public/register/default-1440.webp) |
| errors | 390, 1440 | 200 /register (/register) | Register your restaurant | [errors-390.webp](../screenshots/public/register/errors-390.webp), [errors-1440.webp](../screenshots/public/register/errors-1440.webp) |
| invalid-email | 390, 1440 | 200 /register (/register) | Register your restaurant | [invalid-email-390.webp](../screenshots/public/register/invalid-email-390.webp), [invalid-email-1440.webp](../screenshots/public/register/invalid-email-1440.webp) |

| State | What shows | Source |
|---|---|---|
| loading | Root `src/app/loading.tsx`: `/logo/loader.svg` 80px centred, sr-only "Loading" (route transitions only) | code |
| empty / one item / full | not applicable: no list data | code |
| error | Root `src/app/error.tsx` → `RouteError`; root layout failure → `global-error.tsx` "Something went wrong" / "Mooko couldn't load. Check your connection and try again." with "Try again" and "Homepage" (not rendered: no way to make it fail without changing code) | code |
| offline | Not stored by the service worker; navigation offline shows `/offline` (see offline.md, served-by-worker state) | code `public/sw.js:167-168`, browser |
| no permission / trial ended / suspended | not applicable: public page, no account state | code |
| success | redirect to `/auth/verify` (not submitted here: it creates an account; covered by `self-signup.spec.ts`) | code |

## 9. Data in

not applicable (static page; no queries)

## 10. Data out and side effects

`startRegistration`: rate limits (`app.rate_limits`), `ensureAccountForEmail` (`features/team/accounts.ts:10`: looks up `profiles` by email, else `auth.admin.createUser` with `email_confirm: true` via the service role; the account grants nothing until a membership exists), then `supabase.auth.signInWithOtp` with `shouldCreateUser: false` and redirect `/auth/callback?next=/onboarding` (sends the sign-in email, 07-emails-and-notifications.md), then the `mooko_pending_login` cookie (10 min) and redirect. The response is the same whether or not the email already had an account.

## 11. Roles

Everyone sees the same page; there is no role check.

## 12. Accessibility

Heading order (390): h1 "Register your restaurant".

Landmarks: main.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Mooko home | outline 1px #111111 @0.5 |
| 2 | a | Back to site | outline 2px #111111 |
| 3 | input | fullName | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 4 | input | email | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 5 | input | terms | outline 1px #111111 @0.5 |
| 6 | a | Terms | outline 1px #111111 @0.5 |
| 7 | a | Privacy Policy | outline 1px #111111 @0.5 |
| 8 | button | Continue | shadow #111111 @0.5 0px 0px 0px 3px, |
| 9 | a | Sign in | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 14px / 600 | Back to site | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 13px / 600 | Step 1 of 2 | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Your page goes live today with a 30-day free trial | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 13px / 400 | We'll email you a one-time code. No password neede | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | Already have an account? Sign in | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 34px / 800 | Register your restaurant | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 500 | Your name | 4 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 400 | I agree to the Terms and Privacy Policy. | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 600 | Sign in | 1 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 16px / 600 | Continue | 1 |

Controls under 44px in either dimension at 390: "Mooko home" 84×24, "mk_trap_7f3" 215×24, "terms" 20×20, "Terms" 45×19, "Privacy Policy" 101×19, "Sign in" 49×19 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 228 ms on h1 "Register your restaurant"; 1440px 256 ms on p "One tap. Everything connected.".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 159uqo7mb-fgu.js 43, 0sr43olfo6l6t.js 35, 3s8rtw_40qwpw.js 31, 29f-0ek93s6-4.js 28, 3gd202kmygwbk.js 27.

## 14. Tests

`tests/e2e/self-signup.spec.ts` (validation keeps typed values; terms required; bots get no email; full sign-up), `tests/e2e/marketing.spec.ts`, `responsive.spec.ts`. Not covered: rate-limit messages.

## 15. Known issues and open questions

- After any failed submit the form re-mounts with the echoed name and email, but the terms checkbox has no `defaultChecked`, so a person who had ticked it must tick it again (code `register-form.tsx:23, 60-67`; not exercised in the browser).
- The page is indexable with a canonical, unlike `/login` (noindex).
