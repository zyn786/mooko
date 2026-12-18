# Terms of Service

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/terms` | public | complete | 2026-12-18 | all V2 flags on (port 3100) | anonymous |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/terms/page.tsx` (static copy) | code |
| Layout | `src/components/marketing/blocks.tsx:30` `MarketingShell` (header, footer, contact panel, scroll reveal) | code |
| Title | "Terms of Service · Mooko" | browser |
| Description | "The rules for using Mooko." | browser |
| Canonical | https://www.mooko.app/terms | browser |
| Robots | none (indexable) | browser |
| Social image | https://www.mooko.app/og/mooko-terms.png | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | s-maxage=31536000 | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

State the rules for using Mooko: accounts, content, guest feedback and reviews, plans and billing, availability.


Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| Mooko home | / | header |  |
| How it works | /#how-it-works | header |  |
| Features | /#features | header |  |
| Pricing | /#pricing | header |  |
| Contact | #contact | header |  |
| Sign in | /login | header |  |
| Get started | /register | header |  |
| Accounts and approval | #accounts | main |  |
| Your content | #content | main |  |
| Guest feedback and reviews | #feedback | main |  |
| Plans and billing | #billing | main |  |
| Availability | #availability | main |  |
| Email us | mailto:support@mooko.app | main |  |
| Ask on WhatsApp | https://wa.me/<support WhatsApp number>?text=Hi%20Mooko%2C%20I%20have%20a%20question%20about%20my%20restaurant. | main | new tab |
| Read our Privacy Policy | /privacy | main |  |
| Guest page | /#features | footer |  |
| Owner dashboard | /#dashboard | footer |  |
| Pricing | /pricing | footer |  |
| Add to home screen (optional) | /install | footer |  |
| FAQ | /#faq | footer |  |
| Updates | #updates | footer |  |
| Register your restaurant | /register | footer |  |
| Restaurant sign in | /login | footer |  |
| Privacy Policy | /privacy | footer |  |
| Terms of Service | /terms | footer |  |

## 3. Layout

`PageIntro`, an "In short" card, then one section per h2.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 4239px | none | sticky header 320×69px top 0px z40 | [default-320.webp](../screenshots/public/terms/default-320.webp) |
| 390px | 3854px | none | sticky header 390×69px top 0px z40 | [default-390.webp](../screenshots/public/terms/default-390.webp) |
| 768px | 3097px | none | sticky header 768×69px top 0px z40 | [default-768.webp](../screenshots/public/terms/default-768.webp) |
| 1440px | 2880px | none | sticky header 1440×69px top 0px z40; sticky nav "On this page" 240×254px top 410px zauto | [default-1440.webp](../screenshots/public/terms/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/69 | header @0/69 |
| main @69/2729 | nav "Main" @10/48 |
| section "Terms of Service" @393/2405 | main @69/2142 |
| nav "On this page" @393/56 | section "Terms of Service" @410/1801 |
| section "In short" @481/402 | nav "On this page" @410/254 |
| section "Accounts and approval" #accounts @939/264 | section "In short" @410/288 |
| section "Your content" #content @1259/320 | section "Accounts and approval" #accounts @754/185 |
| section "Guest feedback and reviews" #feedback @1635/254 | section "Your content" #content @996/213 |
| section "Plans and billing" #billing @1945/128 | section "Guest feedback and reviews" #feedback @1265/175 |
| section "Availability" #availability @2129/184 | section "Plans and billing" #billing @1496/105 |
| aside @2369/297 | section "Availability" #availability @1658/133 |
| footer @2798/1055 | aside @1847/200 |
| nav "Product" @2962/253 | footer @2211/669 |
| nav "Company" @3255/253 | nav "Product" @2276/256 |
| nav "Legal" @3548/121 | nav "Company" @2276/256 |
|  | nav "Legal" @2276/256 |

Text visible at 320 but not 1440: none.

Text visible at 1440 but not 320: "Features", "Sign in".

Header controls by width:

| Width | Items in order (w×h px) |
|---|---|
| 320px | Mooko home → / (80×26); Get started → /register (134×40); Open menu (44×44) |
| 390px | Mooko home → / (91×26); Get started → /register (134×40); Open menu (44×44) |
| 768px | Mooko home → / (91×26); Sign in → /login (74×40); Get started → /register (134×40); Open menu (44×44) |
| 1440px | Mooko home → / (91×26); How it works → /#how-it-works (116×40); Features → /#features (87×40); Pricing → /#pricing (75×40); Contact → #contact (82×40); Sign in → /login (74×40); Get started → /register (134×40) |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | Get started Legal Terms of Service These | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×3854 |
| main | Legal Terms of Service These terms apply | Inter 15px/22.5px 400 (1440: 16px/24px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 390×2729 |
| h1 | Terms of Service | Plus Jakarta Sans 40px/42.4px 800 ls -1.6px (1440: 64px/65.28px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×42 |
| h2 | In short | Plus Jakarta Sans 24px/32px 800 ls -0.72px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 302×32 |
| bodyText | Legal | Inter 13px/16.9px 600 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 999px | 4px 12px 4px 10px | rgba(17, 17, 17, 0.12) 0px 0px 0px 1px inset | 70×30 |
| mutedText | These terms apply when you use Mooko, ei | Inter 18px/28px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×84 |
| limeButton | Email us | Inter 16px/24px 600 | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 3.35544e+07px | 0px 16px | none | 302×48 |
| outlineButton | Ask on WhatsApp | Inter 16px/24px 600 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 16px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 302×48 |
| textLink | Read our Privacy Policy | Inter 15px/22.5px 600 (1440: 16px/24px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 192×44 |
| headerBar | Get started | Inter 15px/22.5px 400 | #111111 (brand black / --foreground) | #F7F7F5 @0.96 (hard-coded) | none | 0px | 0px | none | 390×69 |
| footer | One tap. Everything connected. Product H | Inter 15px/22.5px 400 (1440: 16px/24px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #000000 @0.08 (hard-coded) | 0px | 0px | none | 390×1055 |

Icons (lucide, rendered size, count at 390): arrow-right 14px ×1, chevron-down 20px ×1, check 14px ×4, mail 16px ×1, message-circle 16px ×1, arrow-right 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 91x26 | "Mooko" | lazy |
| img | /logo/logo-static.svg | 512x146 | 84x24 | "Mooko" | lazy |
| img | /logo/logo-static.svg | 512x146 | 424x121 | "Mooko" | lazy |

Motion at 390 (computed after load): `p.ed-up.ed-label` ed-up 0.9s cubic-bezier(0.22, 1, 0.36, 1) ×1; `h1.ed-up.ed-h2.mt-4` ed-up 0.9s cubic-bezier(0.22, 1, 0.36, 1) ×1 delay 0.08s; `div.ed-up.mx-auto.mt-5` ed-up 0.9s cubic-bezier(0.22, 1, 0.36, 1) ×1 delay 0.16s. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (3); color, background-color 0.3s, 0.3s cubic-bezier(0.22, 1, 0.36, 1), cubic-be (13); transform, translate, scale, rotate 0.3s cubic-bezier(0.4, 0, 0.2, 1) (1); transform, translate, scale, rotate 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Get started

**main**

- Legal
- Terms of Service
- These terms apply when you use Mooko, either as a restaurant or as a guest visiting a restaurant page.
- Last updated 1 December 2026
- On this page
- In short
- You own your menu, photos and other content.
- You keep your prices, allergens and other details accurate.
- Guest feedback is private to you. Never pressure or filter guests to change public reviews.
- Billing is handled manually for now. We tell you before anything changes.
- Accounts and approval
- You must give accurate information and keep access to your email address.
- New restaurants are reviewed before their page goes live. We may decline or suspend a restaurant that breaks these terms.
- You are responsible for what your team does in your dashboard.
- Your content
- You own your menu, photos and other content. You let us host and show it to provide the service.
- Prices, menu items, allergens, opening hours and Wi-Fi details are your responsibility. Keep them accurate.
- Don't upload anything you don't have the right to use, or anything unlawful or misleading.
- Guest feedback and reviews
- Guest feedback is private to the restaurant. Use guests' contact details only to reply to them.
- You must not pressure, reward or filter guests to change public reviews. Mooko offers every guest the same optional Google review link, whatever their rating.
- Plans and billing
- Plans and prices are agreed with Mooko. Billing is handled manually for now; we'll tell you before anything changes.
- Availability
- We work hard to keep Mooko running, but we can't promise it will always be available or error-free. To the extent the law allows, our liability is limited to the fees you paid us in the previous three months.
- Questions about these terms?
- Write to support@mooko.app or message us on WhatsApp.
- Email us
- Ask on WhatsApp
- Read our Privacy Policy

**footer**

- One tap. Everything connected.
- Product
- How it works
- Guest page
- Owner dashboard
- Pricing
- Add to home screen (optional)
- Company
- FAQ
- Updates
- Contact
- Register your restaurant
- Restaurant sign in
- Legal
- Privacy Policy
- Terms of Service
- © Mooko · Made for cafés and restaurants in Pakistan.

**header at 1440**

- How it works
- Features
- Pricing
- Contact
- Sign in
- Get started

**aria-labels**: `a: Mooko home`, `nav: Main`, `button: Open menu`, `section: Terms of Service`, `nav: On this page`, `nav: Product`, `nav: Company`, `nav: Legal`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", "Mooko"

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Mooko home | link | header | always | navigates to `/` | 91×26 | 91×26 |
| Get started | link | header | always | navigates to `/register` | 134×40 | 134×40 |
| Open menu | button | header | always |  | 44×44 | hidden |
| On this page | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 350×56 | hidden |
| Email us | link | main | always | navigates to `mailto:support@mooko.app` | 302×48 | 120×48 |
| Ask on WhatsApp | link | main | always | navigates to `https://wa.me/<support WhatsApp number>?text=Hi%20Mooko%2C%20I%20have%20a%20question%20about%20my%20restaurant.` (new tab) | 302×48 | 196×48 |
| Read our Privacy Policy | link | main | always | navigates to `/privacy` | 192×44 | 204×44 |
| How it works | link | footer | always | navigates to `/#how-it-works` | 92×44 | 116×40 |
| Guest page | link | footer | always | navigates to `/#features` | 82×44 | 82×44 |
| Owner dashboard | link | footer | always | navigates to `/#dashboard` | 127×44 | 127×44 |
| Pricing | link | footer | always | navigates to `/pricing` | 49×44 | 49×44 |
| Add to home screen (optional) | link | footer | always | navigates to `/install` | 215×44 | 206×45 |
| FAQ | link | footer | always | navigates to `/#faq` | 29×44 | 29×44 |
| Updates | link | footer | always | opens the panel or section `#updates` on this page | 59×44 | 59×44 |
| Contact | link | footer | always | opens the panel or section `#contact` on this page | 56×44 | 82×40 |
| Register your restaurant | link | footer | always | navigates to `/register` | 170×44 | 170×44 |
| Restaurant sign in | link | footer | always | navigates to `/login` | 127×44 | 127×44 |
| Privacy Policy | link | footer | always | navigates to `/privacy` | 99×44 | 99×44 |
| Terms of Service | link | footer | always | navigates to `/terms` | 121×44 | 121×44 |
| Features | link | header | 1440 only | navigates to `/#features` | hidden | 87×40 |
| Pricing | link | header | 1440 only | navigates to `/#pricing` | hidden | 75×40 |
| Sign in | link | header | 1440 only | navigates to `/login` | hidden | 74×40 |
| Accounts and approval | link | main | 1440 only | navigates to `#accounts` | hidden | 240×40 |
| Your content | link | main | 1440 only | navigates to `#content` | hidden | 240×40 |
| Guest feedback and reviews | link | main | 1440 only | navigates to `#feedback` | hidden | 240×40 |
| Plans and billing | link | main | 1440 only | navigates to `#billing` | hidden | 240×40 |
| Availability | link | main | 1440 only | navigates to `#availability` | hidden | 240×40 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

not applicable (no form on this page)

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /terms | Terms of Service | [default-320.webp](../screenshots/public/terms/default-320.webp), [default-390.webp](../screenshots/public/terms/default-390.webp), [default-768.webp](../screenshots/public/terms/default-768.webp), [default-1440.webp](../screenshots/public/terms/default-1440.webp) |

| State | What shows | Source |
|---|---|---|
| loading | Root `src/app/loading.tsx`: `/logo/loader.svg` 80px centred, sr-only "Loading" (route transitions only) | code |
| empty / one item / full | not applicable: no list data | code |
| error | Root `src/app/error.tsx` → `RouteError`; root layout failure → `global-error.tsx` "Something went wrong" / "Mooko couldn't load. Check your connection and try again." with "Try again" and "Homepage" (not rendered: no way to make it fail without changing code) | code |
| offline | Not stored by the service worker; navigation offline shows `/offline` (see offline.md, served-by-worker state) | code `public/sw.js:167-168`, browser |
| no permission / trial ended / suspended | not applicable: public page, no account state | code |

## 9. Data in

not applicable (static page; no queries)

## 10. Data out and side effects

not applicable (the page writes nothing)

## 11. Roles

Everyone sees the same page; there is no role check.

## 12. Accessibility

Heading order (390): h1 "Terms of Service" → h2 "In short" → h2 "Accounts and approval" → h2 "Your content" → h2 "Guest feedback and reviews" → h2 "Plans and billing" → h2 "Availability" → h2 "Questions about these terms?".

Landmarks: header, main, section "Terms of Service", nav "On this page", section "In short", section "Accounts and approval", section "Your content", section "Guest feedback and reviews", section "Plans and billing", section "Availability", aside, footer, nav "Product", nav "Company", nav "Legal".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Mooko home | outline 1px #111111 @0.5 |
| 2 | a | Get started | outline 2px #111111 |
| 3 | button | Open menu | outline 2px #111111 |
| 4 | summary | On this page | outline 1px #111111 @0.5 |
| 5 | a | Email us | shadow #111111 @0.5 0px 0px 0px 3px, |
| 6 | a | Ask on WhatsApp | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 7 | a | Read our Privacy Policy | outline 1px #111111 @0.5 |
| 8 | a | How it works | outline 2px #111111 |
| 9 | a | Guest page | outline 2px #111111 |
| 10 | a | Owner dashboard | outline 2px #111111 |
| 11 | a | Pricing | outline 2px #111111 |
| 12 | a | Add to home screen (optional) | outline 2px #111111 |
| 13 | a | FAQ | outline 2px #111111 |
| 14 | a | Updates | outline 2px #111111 |
| 15 | a | Contact | outline 2px #111111 |
| 16 | a | Register your restaurant | outline 2px #111111 |
| 17 | a | Restaurant sign in | outline 2px #111111 |
| 18 | a | Privacy Policy | outline 2px #111111 |
| 19 | a | Terms of Service | outline 2px #111111 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 18px / 400 | These terms apply when you use Mooko, either as a | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | Last updated 1 December 2026 | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Write to support@mooko.app or message us on WhatsA | 14 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | © Mooko · Made for cafés and restaurants in Pakist | 1 |
| 9.82 | yes | #3F3F3F (hard-coded) | #F7F7F5 (--background) | 16px / 400 | You must give accurate information and keep access | 10 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 16px / 600 | Email us | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 13px / 600 | Legal | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 40px / 800 | Terms of Service | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 24px / 800 | Accounts and approval | 5 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 600 | Read our Privacy Policy | 1 |

Controls under 44px in either dimension at 390: "Mooko home" 91×26, "Get started" 134×40, "FAQ" 29×44 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 192 ms on span "Guest feedback is private to you. Never pressure or filter g"; 1440px 240 ms on li "New restaurants are reviewed before their page goes live. We".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 159uqo7mb-fgu.js 43, 04aikeb2p1c_n.js 36, 0sr43olfo6l6t.js 35, 36iqzvxb4eamb.js 26, 02z0i5u8d6k87.js 25.

## 14. Tests

`tests/e2e/marketing.spec.ts`; linked from register (`self-signup.spec.ts`).

## 15. Known issues and open questions

None found.
