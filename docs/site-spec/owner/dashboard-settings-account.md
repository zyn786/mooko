# Account (owner dashboard)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/dashboard/settings/account` | owner | complete | 2026-12-29 | all V2 flags on (port 3100); no flag; the Emails section needs `V2_NOTIFICATIONS` and `V2_ANALYTICS` (flags-off state has none) | local test owner and manager of Caffé Praha (Growth plan, grandfathered, active, 1 branch, 3 dashboard members, 4 counter tiles, 5 devices); local test owner of Bc Cafe (Starter trial, sparse profile, no Wi-Fi); local test owner of Spec Test Cafe (Starter trial, made in Step 8b); a local account with no restaurant |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/dashboard/settings/account/page.tsx`; form `src/features/settings/components/account-form.tsx`; actions `saveAccount`, `signOutEverywhere` in `src/features/settings/actions.ts`; weekly email switch `src/features/notifications/components/weekly-digest-switch.tsx` | code |
| Who can open it | any signed-in user: the page reads only the user (`access.ctx`), so it also works with no restaurant and for any role; signed out → the proxy redirects to `/login?next=…` | code, browser |
| Title | "Account · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

The signed-in person's own settings: name and phone, the weekly summary email, how sign-in works, sign out everywhere, and how to get or delete data. Primary action: "Save account".

|  |  |
|---|---|
| Arrives from | Settings → Account, the top-bar profile menu, old `/dashboard/settings/security` and `/privacy` (308) |
| Exits | "Settings" back link, `mailto:support@mooko.app`, "Privacy policy" → `/privacy`, "Sign out of all devices" → `/login` |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| Dashboard home | /dashboard | other |  |
| Home | /dashboard | other |  |
| Menu | /dashboard/menu | other |  |
| QR & NFC | /dashboard/qr | other |  |
| Feedback 13 new | /dashboard/feedback | other |  |
| Orders | /dashboard/orders | other |  |
| Analytics | /dashboard/analytics | other |  |
| Loyalty | /dashboard/loyalty | other |  |
| Settings | /dashboard/settings | other |  |
| Page live | /b/cafe-praha | other | new tab |
| support@mooko.app | mailto:support@mooko.app | main |  |
| Privacy policy | /privacy | main |  |
| 9+ (13 unread) Feedback | /dashboard/feedback | other |  |

## 3. Layout

1. "Settings" back link, h1 "Account", "Your details, emails, sign-in and data."
2. **Account card**: a 56px black tile with lime initials (from the name, else the first letter of the email), the name in bold ("Your account" when empty) and the email with a mail icon; under a hairline the form: "Your name", "Phone (optional)" side by side from 640px, then "Email" as a locked grey box with a lock icon and the hint "You sign in with this address. Contact support to change it.", then "Save account".
3. **Emails** (owners only, with notifications and analytics on): the "Weekly summary email" switch card.
4. **Sign-in**: "How you sign in" card (black icon tile) "Mooko has no passwords. Each sign-in uses a one-time code sent to <email>, so keep that inbox secure."; for Super Admin accounts a "Two-factor authentication" card; "Sign out everywhere" card with a red icon tile and the red outline button "Sign out of all devices" (full width on phones).
5. **Your data**: "Get or delete your data" card with the support address.
6. A closing line "What Mooko records about your guests, and why: Privacy policy."

Width capped at 672px. The dashboard shell (sidebar, top bar with "Page live" / trial chips, bell and profile, phone tab bar) is described in `owner/dashboard.md` and `04-navigation.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 2172px | none | sticky header 320×53px top 0px z30; fixed nav "Quick navigation" 320×54px bottom 0px z30 | [default-320.webp](../screenshots/owner/dashboard-settings-account/default-320.webp) |
| 390px | 1922px | none | sticky header 390×53px top 0px z30; fixed nav "Quick navigation" 390×54px bottom 0px z30 | [default-390.webp](../screenshots/owner/dashboard-settings-account/default-390.webp) |
| 768px | 1558px | none | sticky header 768×53px top 0px z30; fixed nav "Quick navigation" 768×54px bottom 0px z30 | [default-768.webp](../screenshots/owner/dashboard-settings-account/default-768.webp) |
| 1440px | 1508px | none | sticky aside 256×900px top 0px zauto; sticky div 1184×64px top 0px z30 | [default-1440.webp](../screenshots/owner/dashboard-settings-account/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/53 | aside @0/900 |
| nav "Quick navigation" @790/54 | nav "Dashboard" @120/366 |
| main @53/1869 | main @64/1444 |
| section "Emails" @736/299 | section "Emails" @665/177 |
| section "Sign-in" @1067/400 | section "Sign-in" @874/340 |
| section "Your data" @1499/235 | section "Your data" @1246/170 |

Text visible at 320 but not 1440: "9+", "unread)", "More".

Text visible at 1440 but not 320: "owner", "new", "Orders", "Analytics", "Loyalty", "Page live", "PO".

Header controls by width:

| Width | Items in order (w×h px) |
|---|---|
| 320px | Dashboard home → /dashboard (63×18) |
| 390px | Dashboard home → /dashboard (63×18) |
| 768px | Dashboard home → /dashboard (63×18) |
| 1440px | none |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | Caffé Praha Home Menu QR & NFC 9+ (13 un | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×1922 |
| main | Settings Account Your details, emails, s | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 112px | none | 390×1869 |
| h1 | Account | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| h2 | Emails | Plus Jakarta Sans 13px/19.5px 600 ls -0.325px (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px 4px | none | 350×20 |
| bodyText | Your details, emails, sign-in and data. | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×24 |
| mutedText | Your details, emails, sign-in and data. | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×24 |
| primaryButton | Save account | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 16px | none | 316×44 |
| outlineButton | Sign out of all devices | Inter 16px/24px 600 (1440: 14px/20px) | #C10007 (hard-coded) | #FFFFFF (white / --card) | 1px solid #FFC9C9 (hard-coded) | 12px | 8px 16px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 264×44 |
| textLink | support@mooko.app | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 151×19 |
| input |  | Inter 16px/24px 400 (1440: 14px/21px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #D4D4CE (--input) | 12px | 4px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 316×44 |
| label | Your name | Inter 15px/15px 500 (1440: 14px/14px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 316×15 |
| card | P Your account praha.owner@example.test | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 20px 0px | none | 350×488 |
| headerBar | Caffé Praha | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×53 |

Icons (lucide, rendered size, count at 390): layout-dashboard 24px ×1, utensils 24px ×1, qr-code 24px ×1, message-square-heart 24px ×1, ellipsis 24px ×1, chevron-left 16px ×1, mail 14px ×1, lock 16px ×1, chart-no-axes-column 16px ×1, key-round 20px ×1, log-out 20px ×1, file-down 20px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 63x18 | "Mooko" | lazy |
| img | /logo/logo.svg |  | 0x0 | "Mooko" | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_72,h_72,g_auto/v1796484336/mooko/restaurants/d9b | 72x72 | 0x0 | "" (decorative) |  |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1; `div.rise.max-w-2xl.space-y-8` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.07s; `div.flex.flex-col.gap-(--card-gap)` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.07s. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (9); color, background-color, border-color, outline-color, text-d 0.2s cubic-bezier(0.4, 0, 0.2, 1) (5); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (2); all 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1); transform, translate, scale, rotate 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Caffé Praha

**main**

- Settings
- Account
- Your details, emails, sign-in and data.
- P
- Your account
- praha.owner@example.test
- Your name
- Phone (optional)
- Email
- praha.owner@example.test
- You sign in with this address. Contact support to change it.
- Save account
- Emails
- Weekly summary email
- Mondays at 7 am: last week's guest visits, new and returning guests, stamps and rewards, compared with the week before. Only to you; other owners choose for themselves. Email delivery isn't set up on this server yet, so nothing is sent for now.
- Sign-in
- How you sign in
- Mooko has no passwords. Each sign-in uses a one-time code sent to praha.owner@example.test, so keep that inbox secure.
- Sign out everywhere
- Lost a phone or used a shared computer? This signs you out on every device, including this one.
- Sign out of all devices
- Your data
- Get or delete your data
- For a copy of your restaurant's data, or to delete it, email support@mooko.app from your account email. Guests who ask about their feedback can be pointed to the same address.
- What Mooko records about your guests, and why: Privacy policy.

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- praha.manager@example.test
- manager
- PM
- Spec Test Cafe
- ST
- Spec Tester
- spec.reg@example.test
- Free trial: 21 days left
- Enter your name.
- Check the highlighted fields.
- spec.new@example.test
- SN

**aria-labels**: `a: Dashboard home`, `nav: Quick navigation`, `a: Dashboard home`, `nav: Dashboard`, `ul: Status`, `button: 13 new feedback`, `button: Account menu`, `svg: Locked`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", ""

**Placeholders**: phone: 0300 1234567

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Dashboard home | link | header | always | navigates to `/dashboard` | 63×18 | 92×24 |
| Home | link | other | always | navigates to `/dashboard` | 75×49 | 231×44 |
| Menu | link | other | always | navigates to `/dashboard/menu` | 75×49 | 231×44 |
| QR & NFC | link | other | always | navigates to `/dashboard/qr` | 75×49 | 231×44 |
| 9+ (13 unread) Feedback | link | other | always | navigates to `/dashboard/feedback` | 75×49 | hidden |
| More | button | other | always |  | 75×49 | hidden |
| Settings | link | main | always | navigates to `/dashboard/settings` | 87×44 | 231×44 |
| fullName | input (text) | main | always |  | 316×44 | 301×44 |
| phone | input (tel) | main | always |  | 316×44 | 301×44 |
| Save account | button | main | always | `saveAccount`: updates `profiles.full_name` and `phone`; toast "Account saved." | 316×44 | 124×44 |
| (no name) | switch | main | always |  | 51×31 | 32×18 |
| Sign out of all devices | button | main | always | form post to `signOutEverywhere`: `auth.signOut({ scope: "global" })` ends every session of this account, this browser too, then redirects to `/login`. No confirmation | 264×44 | 182×44 |
| support@mooko.app | link | main | always | `mailto:support@mooko.app` | 151×19 | 141×17 |
| Privacy policy | link | main | always | → `/privacy` | 100×19 | 94×17 |
| Feedback 13 new | link | other | 1440 only | navigates to `/dashboard/feedback` | hidden | 231×44 |
| Orders | link | other | 1440 only | navigates to `/dashboard/orders` | hidden | 231×44 |
| Analytics | link | other | 1440 only | navigates to `/dashboard/analytics` | hidden | 231×44 |
| Loyalty | link | other | 1440 only | navigates to `/dashboard/loyalty` | hidden | 231×44 |
| Page live | link | other | 1440 only | navigates to `/b/cafe-praha` | hidden | 107×36 |
| 13 | button | other | 1440 only |  | hidden | 44×44 |
| PO | button | other | 1440 only |  | hidden | 44×44 |

Role required: any signed-in user. Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

**Account** (`account-form.tsx`, server action, `noValidate`):

| Field | Type | Rules | Error |
|---|---|---|---|
| Your name (`fullName`) | text, `autocomplete=name`, required | trimmed, 1-120 characters | "Enter your name." |
| Phone (optional) (`phone`) | tel, placeholder "0300 1234567" | optional Pakistani phone (`optionalPhone`, `src/lib/validation`) | the validator's message |
| Email | read-only text with a lock | not editable | — |

Refused input: field errors under the fields and the toast "Check the highlighted fields." (browser, state name-error). Success: toast "Account saved." and the page refreshes (code).

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /dashboard/settings/account | Account | [default-320.webp](../screenshots/owner/dashboard-settings-account/default-320.webp), [default-390.webp](../screenshots/owner/dashboard-settings-account/default-390.webp), [default-768.webp](../screenshots/owner/dashboard-settings-account/default-768.webp), [default-1440.webp](../screenshots/owner/dashboard-settings-account/default-1440.webp) |
| manager | 390, 1440 | 200 /dashboard/settings/account | Account | [manager-390.webp](../screenshots/owner/dashboard-settings-account/manager-390.webp), [manager-1440.webp](../screenshots/owner/dashboard-settings-account/manager-1440.webp) |
| named-owner | 390, 1440 | 200 /dashboard/settings/account | Account | [named-owner-390.webp](../screenshots/owner/dashboard-settings-account/named-owner-390.webp), [named-owner-1440.webp](../screenshots/owner/dashboard-settings-account/named-owner-1440.webp) |
| name-error | 390, 1440 | 200 /dashboard/settings/account (cleared the name and pressed Save account (refused, nothing saved)) | Account | [name-error-390.webp](../screenshots/owner/dashboard-settings-account/name-error-390.webp), [name-error-1440.webp](../screenshots/owner/dashboard-settings-account/name-error-1440.webp) |
| no-restaurant | 390, 1440 | 200 /dashboard/settings/account | Account | [no-restaurant-390.webp](../screenshots/owner/dashboard-settings-account/no-restaurant-390.webp), [no-restaurant-1440.webp](../screenshots/owner/dashboard-settings-account/no-restaurant-1440.webp) |
| flags-off | 390, 1440 | 200 /dashboard/settings/account | Account | [flags-off-390.webp](../screenshots/owner/dashboard-settings-account/flags-off-390.webp), [flags-off-1440.webp](../screenshots/owner/dashboard-settings-account/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| owner without a name | initials "P", "Your account", Emails section shown (default) | browser |
| owner with a name | initials "ST", "Spec Tester" (state named-owner) | browser |
| manager | no Emails section (the weekly summary is the owner's own email) (state manager) | browser |
| name refused | "Enter your name." under the field + toast "Check the highlighted fields." (state name-error) | browser |
| no restaurant | the full page, no Emails section (state no-restaurant) | browser |
| email not set up on the server | the weekly card adds " Email delivery isn't set up on this server yet, so nothing is sent for now." (every local state) | browser |
| Super Admin | "Two-factor authentication" card with the pill "Verified in this session" or "Required for Super Admin" (not rendered: local two-factor is off) | code `page.tsx:111-122` |
| flags off | no Emails section (state flags-off) | browser |

### Tabs, dialogs, sheets, menus and confirmations

Each one below is its own entry. Copy is verbatim; `<…>` marks a value that changes.

#### Card: Weekly summary email

| Item | Value |
|---|---|
| Kind | switch card |
| Opened by | Emails section |
| Title | "Weekly summary email" |
| Text | "Mondays at 7 am: last week's guest visits, new and returning guests, stamps and rewards, compared with the week before. Only to you; other owners choose for themselves." (+ the not-set-up sentence) |
| Fields | switch (`#weekly-digest`) |
| Buttons | none |
| Result | saves at once, optimistic; error toast on failure |
| Roles | owner |
| Evidence | browser: [default-390](../screenshots/owner/dashboard-settings-account/default-390.webp), [default-1440](../screenshots/owner/dashboard-settings-account/default-1440.webp) |

## 9. Data in

`profiles` (email, full_name, phone) of the signed-in user; for owners with notifications and analytics on, `getMyNotificationPrefs` (weekly digest on/off; default on); whether `RESEND_API_KEY` is set.

## 10. Data out and side effects

`saveAccount` → `profiles` update (own row; RLS); the weekly switch → `setWeeklyDigestAction` (the owner's notification preference); `signOutEverywhere` → Supabase global sign-out.

## 11. Roles

Owner: everything, including Emails. Manager and staff-role members: no Emails section. No restaurant: same page without Emails (browser).

## 12. Accessibility

Heading order (390): h1 "Account" → h2 "Emails" → h2 "Sign-in" → h2 "How you sign in" → h2 "Sign out everywhere" → h2 "Your data" → h2 "Get or delete your data".

Landmarks: header, nav "Quick navigation", main, section "Emails", section "Sign-in", section "Your data".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Dashboard home | outline 1px #111111 @0.5 |
| 2 | a | Home | outline 1px #111111 @0.5 |
| 3 | a | Menu | outline 1px #111111 @0.5 |
| 4 | a | QR & NFC | outline 1px #111111 @0.5 |
| 5 | a | 9+ (13 unread) Feedback | outline 1px #111111 @0.5 |
| 6 | button | More | outline 1px #111111 @0.5 |
| 7 | a | Settings | outline 1px #111111 @0.5 |
| 8 | input | fullName | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 9 | input | phone | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 10 | button | Save account | shadow #111111 @0.5 0px 0px 0px 3px, |
| 11 | button |  | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 12 | button | Sign out of all devices | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 13 | a | support@mooko.app | outline 1px #111111 @0.5 |
| 14 | a | Privacy policy | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 500 | Settings | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Your details, emails, sign-in and data. | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 13px / 600 | Emails | 3 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | What Mooko records about your guests, and why: Pri | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | Home | 6 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | praha.owner@example.test | 5 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | You sign in with this address. Contact support to | 1 |
| 6.42 | yes | #C10007 (hard-coded) | #FFFFFF (white / --card) | 16px / 600 | Sign out of all devices | 1 |
| 17.45 | yes | #111111 (brand black / --foreground) | #F6F6F4 (hard-coded) | 16px / 400 | praha.owner@example.test | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 17px / 700 | Caffé Praha | 1 |

Controls under 44px in either dimension at 390: "Dashboard home" 63×18, "" 51×31, "support@mooko.app" 151×19, "Privacy policy" 100×19 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states, and every change was put back after its capture (invented rows marked "Spec test" or "SPEC-TEST-"). Nothing was saved through the page: forms were filled and checked on the client, dialogs were opened and closed without confirming, and "Sign out of all devices" and "Email me a code" were never pressed.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 436 ms on p#email-hint "You sign in with this address. Contact support to change it."; 1440px 288 ms on span "Mondays at 7 am: last week's guest visits, new and returning".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 29f-0ek93s6-4.js 28, 3gd202kmygwbk.js 27, 0r6457oxkpmpf.js 16.

## 14. Tests

`tests/e2e/analytics-settings.spec.ts` (weekly email switch), `tests/e2e/dashboard.spec.ts`.

## 15. Known issues and open questions

- "Sign out of all devices" acts on the first press with no confirmation, and also signs out the device in use (code `page.tsx:126-134`).
- The page description promises "emails" to every role, but managers and accounts without a restaurant get no Emails section (browser, state manager).
