# Pricing

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/pricing` | public | complete | 2026-12-18 | all V2 flags on (port 3100) | anonymous |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/pricing/page.tsx` | code |
| Layout | `src/components/marketing/blocks.tsx:30` `MarketingShell` (header, footer, contact panel, scroll reveal) | code |
| Who can open it | anyone | code |
| Flags | none (flags-off build identical in height) | browser |
| Title | "Pricing · Mooko" | browser |
| Description | "Mooko plans in PKR: Starter, Growth and Chain. 30-day free trial, no setup fee, cancel anytime." | browser |
| Canonical | https://www.mooko.app/pricing | browser |
| Robots | none (indexable) | browser |
| Social image | https://www.mooko.app/og/mooko-pricing.png | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | s-maxage=3600, stale-while-revalidate=82800 | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Show the plans in PKR and how billing works, and send owners to registration. Primary action: "Start free trial" on a plan card → `/register`.

|  |  |
|---|---|
| Arrives from | header/footer "Pricing", home #pricing, billing emails |
| Exits | `/register`, Chain "Contact us" → contact panel, WhatsApp |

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
| Start free trial on Starter | /register | main |  |
| Start free trial on Growth | /register | main |  |
| Contact us about the Chain plan | #contact | main |  |
| Register your restaurant | /register | main |  |
| Ask on WhatsApp | https://wa.me/<support WhatsApp number>?text=Hi%20Mooko%2C%20I%20have%20a%20question%20about%20my%20restaurant. | main | new tab |
| Guest page | /#features | footer |  |
| Owner dashboard | /#dashboard | footer |  |
| Pricing | /pricing | footer |  |
| Add to home screen (optional) | /install | footer |  |
| FAQ | /#faq | footer |  |
| Updates | #updates | footer |  |
| Restaurant sign in | /login | footer |  |
| Privacy Policy | /privacy | footer |  |
| Terms of Service | /terms | footer |  |

## 3. Layout

Order (`page.tsx:7-25`): `PageIntro` (eyebrow "Pricing", h1), plan cards (`PlanCards stacked`, sr-only h2 "Plans"), `BillingExplainer` ("How billing works", 3 steps), `PricingFaq` ("Questions", 4 `<details>`), `CtaBand`. Plan cards stack on phones and sit three across on wide screens; the featured plan (Growth) is the dark card with a "Most popular" lime badge (`sections.tsx:112`).

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 5048px | none | sticky header 320×69px top 0px z40 | [default-320.webp](../screenshots/public/pricing/default-320.webp) |
| 390px | 4764px | none | sticky header 390×69px top 0px z40 | [default-390.webp](../screenshots/public/pricing/default-390.webp) |
| 768px | 3598px | none | sticky header 768×69px top 0px z40 | [default-768.webp](../screenshots/public/pricing/default-768.webp) |
| 1440px | 2900px | none | sticky header 1440×69px top 0px z40 | [default-1440.webp](../screenshots/public/pricing/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/69 | header @0/69 |
| main @69/3640 | nav "Main" @10/48 |
| section "Plans" @402/1666 | main @69/2163 |
| section "How billing works" @2067/879 | section "Plans" @444/575 |
| section "Questions" @2946/351 | section "How billing works" @1019/490 |
| footer @3709/1055 | section "Questions" @1509/371 |
| nav "Product" @3872/253 | footer @2232/669 |
| nav "Company" @4165/253 | nav "Product" @2297/256 |
| nav "Legal" @4458/121 | nav "Company" @2297/256 |
|  | nav "Legal" @2297/256 |

Sections in order:

| # | Section | Heading | Top / height 390 | Top / height 1440 | Media (img, svg, video) | Calls to action → target |
|---|---|---|---|---|---|---|
| 1 |  | Simple plans. No surprises. | 69 / 333 | 69 / 375 | 0, 0, 0 |  |
| 2 |  | Plans | 402 / 1666 | 444 / 575 | 0, 0, 0 | Start free trial on Starter → /register; Start free trial on Growth → /register; Contact us about the Chain plan → #contact |
| 3 |  | How billing works | 2067 / 879 | 1019 / 490 | 0, 0, 0 |  |
| 4 |  | Questions | 2946 / 351 | 1509 / 371 | 0, 0, 0 |  |
| 5 |  | One tap. Everything connected. | 3297 / 412 | 1880 / 352 | 0, 0, 0 | Register your restaurant → /register; Ask on WhatsApp → https://wa.me/<support WhatsApp number>?text=Hi%20Mooko%2C%20I%20have%20a%20question%20about%20my%20restaurant. |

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
| body | Get started Pricing Simple plans. No sur | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×4764 |
| main | Pricing Simple plans. No surprises. Ever | Inter 15px/22.5px 400 (1440: 16px/24px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 390×3640 |
| h1 | Simple plans. No surprises. | Plus Jakarta Sans 40px/42.4px 800 ls -1.6px (1440: 64px/65.28px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×85 |
| h2 | How billing works | Plus Jakarta Sans 30px/36px 800 ls -0.75px (1440: 36px/40px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×36 |
| h3 | Starter | Plus Jakarta Sans 22px/33px 800 ls -0.44px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 73×33 |
| bodyText | Pricing | Inter 13px/16.9px 600 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 999px | 4px 12px 4px 10px | rgba(17, 17, 17, 0.12) 0px 0px 0px 1px inset | 80×30 |
| mutedText | One location: profile, menu, QR/NFC, fee | Inter 15px/22.5px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 302×45 |
| primaryButton | Start free trial on Starter | Inter 16px/24px 600 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 3.35544e+07px | 0px 24px | none | 302×48 |
| limeButton | Start free trial on Growth | Inter 16px/24px 600 | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 3.35544e+07px | 0px 24px | none | 302×48 |
| outlineButton | Ask on WhatsApp | Inter 16px/24px 600 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 16px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 302×48 |
| headerBar | Get started | Inter 15px/22.5px 400 | #111111 (brand black / --foreground) | #F7F7F5 @0.96 (hard-coded) | none | 0px | 0px | none | 390×69 |
| footer | One tap. Everything connected. Product H | Inter 15px/22.5px 400 (1440: 16px/24px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #000000 @0.08 (hard-coded) | 0px | 0px | none | 390×1055 |
| badge | Most popular | Inter 12px/18px 700 | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 3.35544e+07px | 4px 12px | none | 102×26 |

Icons (lucide, rendered size, count at 390): arrow-right 14px ×1, store 20px ×1, badge-check 20px ×1, receipt-text 20px ×1, check 16px ×1, chevron-down 20px ×4, arrow-right 16px ×1, message-circle 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 91x26 | "Mooko" | lazy |
| img | /logo/logo-static.svg | 512x146 | 84x24 | "Mooko" | lazy |
| img | /logo/logo-static.svg | 512x146 | 424x121 | "Mooko" | lazy |

Motion at 390 (computed after load): `p.ed-up.ed-label` ed-up 0.9s cubic-bezier(0.22, 1, 0.36, 1) ×1; `h1.ed-up.ed-h2.mt-4` ed-up 0.9s cubic-bezier(0.22, 1, 0.36, 1) ×1 delay 0.08s; `div.ed-up.mx-auto.mt-5` ed-up 0.9s cubic-bezier(0.22, 1, 0.36, 1) ×1 delay 0.16s; `h2.reveal.text-3xl.font-extrabold` reveal-in auto linear ×1; `li.reveal.p-6.rounded-[28px]` reveal-in auto linear ×1; `li.reveal.p-6.rounded-[28px]` reveal-in auto linear ×1; `li.reveal.p-6.rounded-[28px]` reveal-in auto linear ×1; `p.reveal.mt-6.inline-flex` reveal-in auto linear ×1; `h2.reveal.text-3xl.font-extrabold` reveal-in auto linear ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (6); color, background-color 0.3s, 0.3s cubic-bezier(0.22, 1, 0.36, 1), cubic-be (13); transform, translate, scale, rotate 0.3s cubic-bezier(0.4, 0, 0.2, 1) (1); opacity, transform 0.5s, 0.5s cubic-bezier(0.2, 0, 0, 1), cubic-bezier (4); transform, translate, scale, rotate 0.15s cubic-bezier(0.4, 0, 0.2, 1) (4). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Get started

**main**

- Pricing
- Simple plans. No surprises.
- Every plan includes the full guest page. Plans differ by branches, menu items, team members and QR/NFC codes.
- Plans
- Starter
- One location: profile, menu, QR/NFC, feedback.
- PKR 1,499
- / month
- Branches
- 1
- Menu items
- 50
- Team members
- 5
- QR/NFC codes
- 5
- Start free trial
- on Starter
- Growth
- Most popular
- Multiple branches and larger menus.
- PKR 2,999
- / month
- About PKR 1,000 per branch
- Branches
- 3
- Menu items
- 150
- Team members
- 10
- QR/NFC codes
- 25
- Start free trial
- on Growth
- Chain
- For groups with many branches. Limits and price agreed with you.
- Custom
- Priced for your group
- Branches
- As needed
- Menu items
- Agreed
- Team members
- Agreed
- QR/NFC codes
- Agreed
- Contact us
- about the Chain plan
- Every plan includes: your restaurant page, digital menu with photos, Wi-Fi, location and hours, private guest feedback, print-ready QR table cards.
- How billing works
- Step 1
- Sign up and go live
- Your page is live straight away with a 30-day free trial. No card needed.
- Step 2
- Choose your plan
- Pick Starter or Growth in Billing whenever you're ready. For Chain, we agree limits and a price with you.
- Step 3
- Pay and send the receipt
- Pay by bank transfer or mobile wallet and upload the receipt. We verify it, usually within one working day.
- No setup fee. Cancel anytime.
- Questions
- What happens when I reach a limit?
- Can I switch plans?
- How does invoicing work?
- What happens after the free trial?
- One tap. Everything connected.
- 30-day free trial, no credit card.
- Register your restaurant
- Ask on WhatsApp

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

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- You can't add more of that thing (for example a new QR code) until you upgrade or remove one. Everyt

**aria-labels**: `a: Mooko home`, `nav: Main`, `button: Open menu`, `ul: Plans`, `nav: Product`, `nav: Company`, `nav: Legal`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", "Mooko"

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Mooko home | link | header | always | navigates to `/` | 91×26 | 91×26 |
| Get started | link | header | always | navigates to `/register` | 134×40 | 134×40 |
| Open menu | button | header | always | opens the phone menu dialog | 44×44 | hidden |
| Start free trial on Starter | link | main | always | navigates to `/register` | 302×48 | 315×48 |
| Start free trial on Growth | link | main | always | navigates to `/register` | 302×48 | 315×48 |
| Contact us about the Chain plan | link | main | always | opens the contact panel (`#contact`) | 302×48 | 315×48 |
| What happens when I reach a limit? | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 350×56 | 768×56 |
| Can I switch plans? | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 350×56 | 768×56 |
| How does invoicing work? | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 350×56 | 768×56 |
| What happens after the free trial? | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 350×56 | 768×56 |
| Register your restaurant | link | main | always | navigates to `/register` | 302×48 | 243×48 |
| Ask on WhatsApp | link | main | always | navigates to `https://wa.me/<support WhatsApp number>?text=Hi%20Mooko%2C%20I%20have%20a%20question%20about%20my%20restaurant.` (new tab) | 302×48 | 196×48 |
| How it works | link | footer | always | navigates to `/#how-it-works` | 92×44 | 116×40 |
| Guest page | link | footer | always | navigates to `/#features` | 82×44 | 82×44 |
| Owner dashboard | link | footer | always | navigates to `/#dashboard` | 127×44 | 127×44 |
| Pricing | link | footer | always | navigates to `/pricing` | 49×44 | 49×44 |
| Add to home screen (optional) | link | footer | always | navigates to `/install` | 215×44 | 206×45 |
| FAQ | link | footer | always | navigates to `/#faq` | 29×44 | 29×44 |
| Updates | link | footer | always | opens the panel or section `#updates` on this page | 59×44 | 59×44 |
| Contact | link | footer | always | opens the panel or section `#contact` on this page | 56×44 | 82×40 |
| Register your restaurant | link | footer | always | navigates to `/register` | 170×44 | 243×48 |
| Restaurant sign in | link | footer | always | navigates to `/login` | 127×44 | 127×44 |
| Privacy Policy | link | footer | always | navigates to `/privacy` | 99×44 | 99×44 |
| Terms of Service | link | footer | always | navigates to `/terms` | 121×44 | 121×44 |
| Features | link | header | 1440 only | navigates to `/#features` | hidden | 87×40 |
| Pricing | link | header | 1440 only | navigates to `/#pricing` | hidden | 75×40 |
| Sign in | link | header | 1440 only | navigates to `/login` | hidden | 74×40 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

not applicable (no form on this page)

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /pricing | Simple plans. No surprises. | [default-320.webp](../screenshots/public/pricing/default-320.webp), [default-390.webp](../screenshots/public/pricing/default-390.webp), [default-768.webp](../screenshots/public/pricing/default-768.webp), [default-1440.webp](../screenshots/public/pricing/default-1440.webp) |
| faq-open | 390, 1440 | 200 /pricing | Simple plans. No surprises. | [faq-open-390.webp](../screenshots/public/pricing/faq-open-390.webp), [faq-open-1440.webp](../screenshots/public/pricing/faq-open-1440.webp) |
| flags-off | 390, 1440 | 200 /pricing | Simple plans. No surprises. | [flags-off-390.webp](../screenshots/public/pricing/flags-off-390.webp), [flags-off-1440.webp](../screenshots/public/pricing/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| loading | Root `src/app/loading.tsx`: `/logo/loader.svg` 80px centred, sr-only "Loading" (route transitions only) | code |
| empty / one item / full | not applicable: no list data | code |
| error | Root `src/app/error.tsx` → `RouteError`; root layout failure → `global-error.tsx` "Something went wrong" / "Mooko couldn't load. Check your connection and try again." with "Try again" and "Homepage" (not rendered: no way to make it fail without changing code) | code |
| offline | Not stored by the service worker; navigation offline shows `/offline` (see offline.md, served-by-worker state) | code `public/sw.js:167-168`, browser |
| no permission / trial ended / suspended | not applicable: public page, no account state | code |
| no active plans | not rendered: would need plan rows changed in the local DB | code |

## 9. Data in

`getPublicPlans()` (`src/features/marketing/queries.ts:22-30`, table `plans`, active only, `sort_order`, cached for hours, tag `public-plans`). Prices are `price_minor` formatted by `formatMoney` (PKR); "About PKR … per branch" divides the price by `limits.branches` (`sections.tsx:73-77`); a plan with `contact_sales` shows "Custom" and "Contact us". Prerendered: `s-maxage=3600, stale-while-revalidate=82800`.

## 10. Data out and side effects

not applicable (the page writes nothing)

## 11. Roles

Everyone sees the same page; there is no role check.

## 12. Accessibility

Heading order (390): h1 "Simple plans. No surprises." → h2 "Plans" (screen-reader only) → h3 "Starter" → h3 "Growth" → h3 "Chain" → h2 "How billing works" → h3 "Sign up and go live" → h3 "Choose your plan" → h3 "Pay and send the receipt" → h2 "Questions" → h2 "One tap. Everything connected.".

Landmarks: header, main, section "Plans", section "How billing works", section "Questions", footer, nav "Product", nav "Company", nav "Legal".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Mooko home | outline 1px #111111 @0.5 |
| 2 | a | Get started | outline 2px #111111 |
| 3 | button | Open menu | outline 2px #111111 |
| 4 | a | Start free trial on Starter | shadow #111111 @0.5 0px 0px 0px 3px, |
| 5 | a | Start free trial on Growth | shadow #111111 @0.5 0px 0px 0px 3px, |
| 6 | a | Contact us about the Chain plan | shadow #111111 @0.5 0px 0px 0px 3px, |
| 7 | summary | What happens when I reach a limit? | outline 2px #111111 |
| 8 | summary | Can I switch plans? | outline 2px #111111 |
| 9 | summary | How does invoicing work? | outline 2px #111111 |
| 10 | summary | What happens after the free trial? | outline 2px #111111 |
| 11 | a | Register your restaurant | shadow #111111 @0.5 0px 0px 0px 3px, |
| 12 | a | Ask on WhatsApp | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 13 | a | How it works | outline 2px #111111 |
| 14 | a | Guest page | outline 2px #111111 |
| 15 | a | Owner dashboard | outline 2px #111111 |
| 16 | a | Pricing | outline 2px #111111 |
| 17 | a | Add to home screen (optional) | outline 2px #111111 |
| 18 | a | FAQ | outline 2px #111111 |
| 19 | a | Updates | outline 2px #111111 |
| 20 | a | Contact | outline 2px #111111 |
| 21 | a | Register your restaurant | outline 2px #111111 |
| 22 | a | Restaurant sign in | outline 2px #111111 |
| 23 | a | Privacy Policy | outline 2px #111111 |
| 24 | a | Terms of Service | outline 2px #111111 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 18px / 400 | Every plan includes the full guest page. Plans dif | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Every plan includes: your restaurant page, digital | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | One location: profile, menu, QR/NFC, feedback. | 24 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 14px / 500 | Priced for your group | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 16px / 400 | Your page is live straight away with a 30-day free | 3 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 18px / 400 | 30-day free trial, no credit card. | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | © Mooko · Made for cafés and restaurants in Pakist | 1 |
| 7.12 | yes | #585858 (hard-coded) | #FFFFFF (white / --card) | 15px / 600 | Step 1 | 3 |
| 9.43 | yes | #B7B7B7 (hard-coded) | #111111 (brand black / --foreground) | 15px / 400 | Multiple branches and larger menus. | 6 |
| 9.43 | yes | #B7B7B7 (hard-coded) | #111111 (brand black / --foreground) | 14px / 500 | About PKR 1,000 per branch | 1 |

Controls under 44px in either dimension at 390: "Mooko home" 91×26, "Get started" 134×40, "FAQ" 29×44 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 224 ms on p "One location: profile, menu, QR/NFC, feedback."; 1440px 216 ms on p "For groups with many branches. Limits and price agreed with".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 159uqo7mb-fgu.js 43, 04aikeb2p1c_n.js 36, 0sr43olfo6l6t.js 35, 36iqzvxb4eamb.js 26, 02z0i5u8d6k87.js 25.

## 14. Tests

`tests/e2e/marketing.spec.ts` (sections present, one h1, no overflow; old URLs redirect to sections; navigation incl. phone menu; pricing shows active DB plans; contact validation and inbox), `tests/e2e/responsive.spec.ts` (no horizontal scroll on public pages per width), `tests/e2e/security-headers.spec.ts`, `tests/e2e/visual.spec.ts` (screenshot comparisons); `tests/e2e/billing.spec.ts`. Not covered: the per-branch price line.

## 15. Known issues and open questions

None found.
