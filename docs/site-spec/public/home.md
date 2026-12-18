# Home (one-page marketing site)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/` | public | complete | 2026-12-18 | all V2 flags on (port 3100) | anonymous |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/page.tsx` | code |
| Layout | root `src/app/layout.tsx` only; `src/components/marketing/blocks.tsx:30` `MarketingShell` (header, footer, contact panel, scroll reveal) | code |
| Loading / error / not-found | root `loading.tsx`, `error.tsx`, `not-found.tsx` | code |
| Who can open it | anyone; no guard | code |
| Flags | none read on this page; flags-off build renders the same sections and height (browser, state flags-off) | code, browser |
| Redirects in | `/index`, `/features`, `/how-it-works`, `/about`, `/contact`, `/updates` → sections of `/` (`next.config.ts`, see 04-navigation.md); an installed app opened at `/` is sent to `/dashboard` once per app session (`StandaloneRedirect`) | code |
| Canonical | rendered as a `<link>` in the page, `${SITE_URL}/` with the trailing slash (`page.tsx:27`) | code |
| Title | "Mooko · One tap. Everything connected." | browser |
| Description | "One QR code or NFC tap opens your café's menu, Wi-Fi, directions, Google reviews and private guest feedback. No app download. 30-day free trial." | browser |
| Canonical | https://www.mooko.app/ | browser |
| Robots | none (indexable) | browser |
| Social image | https://www.mooko.app/og/mooko-home.png | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | s-maxage=3600, stale-while-revalidate=82800 | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Sell Mooko to restaurant owners on one page and send them to registration. Primary action: "Start free trial" / "Register your restaurant" → `/register`.

|  |  |
|---|---|
| Arrives from | search, social links, the guest page footer, an installed app's first launch (redirected away) |
| Main exits | `/register`, `/login` ("Sign in"), `/pricing`, the live demo café page, WhatsApp, the contact panel (`#contact`) |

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
| Start 30-day free trial | /register | main |  |
| Start free trial on Starter | /register | main |  |
| Start free trial on Growth | /register | main |  |
| Contact us about the Chain plan | #contact | main |  |
| Start free trial | /register | main |  |
| Ask on WhatsApp | https://wa.me/<support WhatsApp number>?text=Hi%20Mooko%2C%20I%20have%20a%20question%20about%20my%20restaurant. | main | new tab |
| Ask on WhatsApp <support WhatsApp number> (opens WhatsApp) | https://wa.me/<support WhatsApp number>?text=Hi%20Mooko%2C%20I%20have%20a%20question%20about%20my%20restaurant. | main | new tab |
| Email us support@mooko.app | mailto:support@mooko.app | main |  |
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

Order (code `page.tsx:28-44`): `SiteIntro` overlay, `Hero` #hero, `Ticker`, `Founder` #founder, `WhyMooko` #why, `HowItWorks` #how-it-works, `GuestPage` #features, `PrivateFeedback` #feedback, `OwnerDashboard` #dashboard, `Pricing` #pricing, `Faq` #faq, `Closing` #get-started, then the footer. Two hash-driven panels from `MarketingShell` sit on every marketing page: Contact (`#contact`, `contact-sheet.tsx`) and Updates (`#updates`, `updates-sheet.tsx`, content `src/config/updates.ts`); both are full screen on phones and a right-side sheet from 640px. Phones (≤640px) also get `StickyCta`: a white pill bar 12px above the bottom with "Start free trial" and WhatsApp, shown after #hero scrolls away and hidden while the footer is on screen (`sticky-cta.tsx:9-13`; state sticky-cta). Header behaviour per width is in 04-navigation.md: "Sign in" hidden below 640px, middle nav from 1,180px, the phone "Menu" dialog below that.

**Intro animation** (`src/components/marketing/site-intro.tsx:5-17`): first visit of a browser session only (`sessionStorage` `mooko-site-intro`), not with reduced motion or without JS; about 1.3 s: the logo rises out of a mask, a tagline runs along the bottom with a lime progress hairline, then a two-layer wipe (black, then lime) reveals the page and the hero animates in. The overlay is `aria-hidden` and never blocks input; the `data-site-intro` attribute is removed after 7 s. State intro shows it 450 ms in.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 15845px | none | sticky header 320×69px top 0px z40 | [default-320.webp](../screenshots/public/home/default-320.webp) (scaled 0.8, original 15845px tall) |
| 390px | 15135px | none | sticky header 390×69px top 0px z40 | [default-390.webp](../screenshots/public/home/default-390.webp) (scaled 0.8, original 15135px tall) |
| 768px | 13368px | none | sticky header 768×69px top 0px z40 | [default-768.webp](../screenshots/public/home/default-768.webp) (scaled 0.8, original 13368px tall) |
| 1440px | 11665px | none | sticky header 1440×69px top 0px z40; sticky div 453×666px bottom -2362px zauto | [default-1440.webp](../screenshots/public/home/default-1440.webp) (scaled 0.64, original 11665px tall) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/69 | header @0/69 |
| main @69/14010 | nav "Main" @10/48 |
| section "One tap . Everything connected." #hero @69/1350 | main @69/10928 |
| section "From the founder" #founder @1487/564 | section "One tap . Everything connected." #hero @69/831 |
| section "Small moments that cost you guests." #why @2051/1102 | section "From the founder" #founder @994/623 |
| section "Ready before the lunch rush." #how-it-works @3153/2434 | section "Small moments that cost you guests." #why @1617/883 |
| section "Everything a guest reaches for." #features @5587/1915 | section "Ready before the lunch rush." #how-it-works @2500/2112 |
| section "Hear it before the internet does." #feedback @7502/1008 | section "Everything a guest reaches for." #features @4612/1367 |
| section "Run it from one calm dashboard." #dashboard @8510/2479 | section "Hear it before the internet does." #feedback @5980/728 |
| section "Simple plans in PKR." #pricing @10989/1322 | section "Run it from one calm dashboard." #dashboard @6707/1625 |
| section "Questions owners ask." #faq @12311/937 | section "Simple plans in PKR." #pricing @8332/1184 |
| section "Your guest page, live today." #get-started @13248/831 | section "Questions owners ask." #faq @9516/751 |
| footer @14079/1055 | section "Your guest page, live today." #get-started @10267/729 |
| nav "Product" @14243/253 | footer @10997/669 |
| nav "Company" @14536/253 | nav "Product" @11062/256 |
| nav "Legal" @14829/121 | nav "Company" @11062/256 |
|  | nav "Legal" @11062/256 |

Sections in order:

| # | Section | Heading | Top / height 390 | Top / height 1440 | Media (img, svg, video) | Calls to action → target |
|---|---|---|---|---|---|---|
| 1 | #hero | One tap . Everything connected. | 69 / 1350 | 69 / 831 | 15, 1, 0 | Start 30-day free trial → /register |
| 2 | #founder | From the founder | 1487 / 564 | 994 / 623 | 0, 0, 0 |  |
| 3 | #why | Small moments that cost you guests. | 2051 / 1102 | 1617 / 883 | 0, 0, 0 |  |
| 4 | #how-it-works | Ready before the lunch rush. | 3153 / 2434 | 2500 / 2112 | 3, 1, 0 |  |
| 5 | #features | Everything a guest reaches for. | 5587 / 1915 | 4612 / 1367 | 7, 1, 0 | All → (button); Breakfast → (button); Mains → (button); Drinks → (button); Copy password → (button) |
| 6 | #feedback | Hear it before the internet does. | 7502 / 1008 | 5980 / 728 | 0, 0, 0 |  |
| 7 | #dashboard | Run it from one calm dashboard. | 8510 / 2479 | 6707 / 1625 | 0, 0, 0 |  |
| 8 | #pricing | Simple plans in PKR. | 10989 / 1322 | 8332 / 1184 | 0, 0, 0 | Start free trial on Starter → /register; Start free trial on Growth → /register; Contact us about the Chain plan → #contact; Start free trial → /register; Ask on WhatsApp → https://wa.me/<support WhatsApp number>?text=Hi%20Mooko%2C%20I%20have%20a%20question%20about%20my%20restaurant. |
| 9 | #faq | Questions owners ask. | 12311 / 937 | 9516 / 751 | 0, 0, 0 |  |
| 10 | #get-started | Your guest page, live today. | 13248 / 831 | 10267 / 729 | 0, 0, 0 | Start free trial → /register; Ask on WhatsApp <support WhatsApp number> (opens WhatsApp) → https://wa.me/<support WhatsApp number>?text=Hi%20Mooko%2C%20I%20have%20a%20question%20about%20my%20restaurant.; Email us support@mooko.app → mailto:support@mooko.app |

Text visible at 320 but not 1440: "of 3".

Text visible at 1440 but not 320: "Features", "Sign in", "Chain", "For groups with many branches. Limits and price agreed with you.", "Custom", "Priced for your group", "As needed", "Agreed", "Contact us", "about the", "plan".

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
| body | Get started QR + NFC for cafés and resta | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×15135 |
| main | QR + NFC for cafés and restaurants One t | Inter 15px/22.5px 400 (1440: 16px/24px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 390×14010 |
| h1 | One tap . Everything connected. | Plus Jakarta Sans 52.65px/48.438px 800 ls -2.89575px (1440: 126px/115.92px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×186 |
| h2 | Small moments that cost you guests. | Plus Jakarta Sans 40px/42.4px 800 ls -1.6px (1440: 64px/65.28px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×127 |
| h3 | Guests ask staff for the Wi-Fi. | Plus Jakarta Sans 26px/28.08px 800 ls -0.91px (1440: 42px/45.36px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×56 |
| bodyText | QR + NFC for cafés and restaurants | Inter 15px/22px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 3.35544e+07px | 6px 14px 6px 12px | none | 306×34 |
| mutedText | Powered by MOOKO | Inter 12px/16.8px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 314×16 |
| primaryButton | Copy password | Inter 15px/22.5px 600 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 3.35544e+07px | 0px | none | 278×48 |
| limeButton | Start 30-day free trial | Inter 16px/24px 600 | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 999px | 0px 26px | none | 350×52 |
| card | Wi-Fi LanternLane-Guest Map Lahore Feedb | Inter 15px/21px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 14px 4px | none | 282×98 |
| headerBar | Get started | Inter 15px/22.5px 400 | #111111 (brand black / --foreground) | #F7F7F5 @0.96 (hard-coded) | none | 0px | 0px | none | 390×69 |
| footer | One tap. Everything connected. Product H | Inter 15px/22.5px 400 (1440: 16px/24px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #000000 @0.08 (hard-coded) | 0px | 0px | none | 390×1055 |
| tab | All | Inter 15px/22.5px 600 | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 3.35544e+07px | 0px 16px | none | 51×44 |
| badge | Open until 11 PM | Inter 13px/18.2px 600 | #FFFFFF (white / --card) | #000000 @0.65 (hard-coded) | none | 3.35544e+07px | 0px 14px | #FFFFFF @0.2 0px 0px 0px 1px, rgba(0, 0, 0, 0) 0px 0px 0px 0px | 118×29 |

Icons (lucide, rendered size, count at 390): arrow-right 14px ×1, nfc 16px ×1, utensils 17px ×1, wifi 17px ×1, navigation 17px ×1, clock 18px ×1, star 17px ×1, message-square 17px ×1, phone 18px ×1, at-sign 18px ×1, arrow-right 18px ×2, share-2 14px ×1, utensils 16px ×1, arrow-right 16px ×1, wifi 16px ×3, map-pin 16px ×1, message-square-text 16px ×1, star 16px ×1, arrow-right 13px ×1, clock 16px ×4, chevron-down 16px ×2, phone 16px ×3, arrow-left 16px ×1, search 13px ×1, eye 13px ×1, copy 13px ×1, check 13px ×1, lock 16px ×1, refresh-cw 16px ×1, plus 16px ×1, check 14px ×3, nfc 28px ×1, utensils 20px ×1, wifi 20px ×1, copy 16px ×1, navigation 20px ×1, navigation 16px ×1, clock 20px ×1, star 20px ×5, arrow-right 20px ×1, utensils 24px ×1, qr-code 24px ×1, message-square-text 24px ×1, chart-column 24px ×1, users 24px ×1, monitor-smartphone 24px ×1, mail 20px ×1, shield-check 20px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 91x26 | "Mooko" | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 0x0 | "Mooko" | eager |
| img | /marketing/cover.svg | 300x150 | 282x155 | "" (decorative) | lazy |
| img | /marketing/logo.svg | 150x150 | 52x52 | "" (decorative) | lazy |
| img | /marketing/dish-omelette.svg | 150x150 | 23x23 | "" (decorative) | lazy |
| img | /marketing/dish-chai.svg | 150x150 | 23x23 | "" (decorative) | lazy |
| img | /marketing/dish-caesar.svg | 150x150 | 231x103 | "" (decorative) | lazy |
| img | /marketing/dish-chai.svg | 150x150 | 231x103 | "" (decorative) | lazy |
| img | /marketing/dish-caesar.svg | 150x150 | 185x90 | "" (decorative) | lazy |
| img | /marketing/dish-latte.svg | 150x150 | 185x90 | "" (decorative) | lazy |
| img | /marketing/dish-chai.svg | 150x150 | 185x90 | "" (decorative) | lazy |
| img | /marketing/dish-omelette.svg | 150x150 | 61x61 | "" (decorative) | lazy |
| img | /marketing/dish-sandwich.svg | 150x150 | 61x61 | "" (decorative) | lazy |
| img | /marketing/dish-caesar.svg | 150x150 | 61x61 | "" (decorative) | lazy |
| img | /marketing/dish-soup.svg | 150x150 | 61x61 | "" (decorative) | lazy |
| img | /marketing/dish-latte.svg | 150x150 | 61x61 | "" (decorative) | lazy |
| img | /marketing/dish-chai.svg | 150x150 | 61x61 | "" (decorative) | lazy |
| img | /marketing/dish-omelette.svg | 150x150 | 40x40 | "" (decorative) | lazy |
| img | /marketing/dish-caesar.svg | 150x150 | 40x40 | "" (decorative) | lazy |
| img | /marketing/dish-soup.svg | 150x150 | 40x40 | "" (decorative) | lazy |
| img | /marketing/dish-omelette.svg | 150x150 | 40x40 | "" (decorative) | lazy |
| img | /marketing/dish-sandwich.svg | 150x150 | 40x40 | "" (decorative) | lazy |
| img | /marketing/dish-caesar.svg | 150x150 | 40x40 | "" (decorative) | lazy |
| img | /marketing/dish-soup.svg | 150x150 | 40x40 | "" (decorative) | lazy |
| img | /marketing/dish-latte.svg | 150x150 | 0x0 | "" (decorative) | lazy |
| img | /marketing/dish-chai.svg | 150x150 | 0x0 | "" (decorative) | lazy |
| img | /marketing/logo.svg | 150x150 | 48x48 | "" (decorative) | lazy |
| img | /logo/logo-static.svg | 512x146 | 84x24 | "Mooko" | lazy |
| img | /logo/logo-static.svg | 512x146 | 424x121 | "Mooko" | lazy |

Motion at 390 (computed after load): `div.ed-intro-lime` ed-wipe 0.45s cubic-bezier(0.76, 0, 0.24, 1) ×1 delay 0.85s; `div.ed-intro-panel` ed-wipe 0.45s cubic-bezier(0.76, 0, 0.24, 1) ×1 delay 0.75s; `div.ed-intro-center` ed-intro-out 0.22s cubic-bezier(0.4, 0, 1, 1) ×1 delay 0.62s; `div.ed-intro-logo` ed-intro-rise 0.5s cubic-bezier(0.22, 1, 0.36, 1) ×1 delay 0.05s; `div.ed-intro-foot` ed-intro-out 0.22s cubic-bezier(0.4, 0, 1, 1) ×1 delay 0.62s; `span.ed-intro-tag` ed-intro-fade 0.3s cubic-bezier(0.22, 1, 0.36, 1) ×1 delay 0.15s; `div.ed-intro-progress` ed-intro-bar 0.6s cubic-bezier(0.65, 0, 0.35, 1) ×1 delay 0.05s; `p.ed-up.ed-hero-badge.flex` ed-up 0.9s cubic-bezier(0.22, 1, 0.36, 1) ×1; `span` ed-mask-up 1s cubic-bezier(0.22, 1, 0.36, 1) ×1 delay 0.05s; `path` ed-nfc-emit, ed-nfc-pulse 0.65s, 2.4s cubic-bezier(0.22, 1, 0.36, 1), ease-in-out ×1, infinite delay 0.7s, 1.5s; `path` ed-nfc-emit, ed-nfc-pulse 0.65s, 2.4s cubic-bezier(0.22, 1, 0.36, 1), ease-in-out ×1, infinite delay 0.83s, 1.7s; `path` ed-nfc-emit, ed-nfc-pulse 0.65s, 2.4s cubic-bezier(0.22, 1, 0.36, 1), ease-in-out ×1, infinite delay 0.96s, 1.9s; `span` ed-mask-up 1s cubic-bezier(0.22, 1, 0.36, 1) ×1 delay 0.18s; `span` ed-mask-up 1s cubic-bezier(0.22, 1, 0.36, 1) ×1 delay 0.31s; `span.ed-mark` ed-draw 0.9s cubic-bezier(0.22, 1, 0.36, 1) ×1 delay 1s; `div.ed-up.mt-6` ed-up 0.9s cubic-bezier(0.22, 1, 0.36, 1) ×1 delay 0.2s; `div.ed-up.mt-8.flex` ed-up 0.9s cubic-bezier(0.22, 1, 0.36, 1) ×1 delay 0.55s; `div.ed-up.relative.isolate` ed-up 0.9s cubic-bezier(0.22, 1, 0.36, 1) ×1 delay 0.4s; `div.hp-profile` hp-profile 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite; `div.relative.h-48.overflow-hidden` hp-card-in 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite; `div.hp-cover.absolute.inset-0` hp-cover 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite; `div.relative.-mt-9.flex` hp-card-in 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite delay 0.09s; `div.hp-menu-card.relative.rounded-2xl` hp-rise, hp-press-menu 16s, 16s cubic-bezier(0.22, 1, 0.36, 1), cubic-bezier(0.22, 1, 0.36, 1) ×infinite, infinite delay 0.07s, 0s; `span.hp-tap.hp-tap-menu` hp-tap-menu 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite; `div.flex.justify-center.rounded-2xl` hp-rise 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite delay 0.14s; `span.relative.flex.max-w-[25%]` hp-flash 16s linear ×infinite; `span.hp-tap.hp-tap-wifi.!top-6` hp-tap-wifi 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite; `div.space-y-2.5` hp-rise 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite delay 0.21s; `div.mt-6.space-y-2.5.px-5` hp-rise 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite delay 0.21s; `p.mt-6.flex.items-center` hp-rise 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite delay 0.21s; `div.hp-menu` hp-menu 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite; `div.hp-menu-list.space-y-5.px-4` hp-scroll 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite; `div.hp-scrim` hp-scrim 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite; `div.hp-sheet` hp-sheet 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite; `span.hp-copy.mt-4.flex` hp-press-copy 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite; `div.hp-toast` hp-toast 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite; `div.hp-intro` hp-intro 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite; `span.hp-intro-welcome` hp-intro-in 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite; `span.hp-intro-name` hp-intro-in-name 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite; `span.hp-letter` hp-letter 16s cubic-bezier(0.22, 1, 0.36, 1) ×infinite. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (3); color, background-color 0.3s, 0.3s cubic-bezier(0.22, 1, 0.36, 1), cubic-be (15); transform, translate, scale, rotate 0.3s cubic-bezier(0.4, 0, 0.2, 1) (1); opacity, background-color, color 0.45s, 0.45s, 0.45s cubic-bezier(0.22, 1, 0.36, 1), cubic-be (4); opacity, transform 0.5s, 0.5s cubic-bezier(0.2, 0, 0, 1), cubic-bezier (32); background-size 0.9s cubic-bezier(0.22, 1, 0.36, 1) (1); transform, color 0.55s, 0.55s cubic-bezier(0.22, 1, 0.36, 1), cubic-be (12); background-color, color 0.5s, 0.5s cubic-bezier(0.22, 1, 0.36, 1), cubic-be (3); opacity, transform 0.9s, 0.9s cubic-bezier(0.22, 1, 0.36, 1), cubic-be (3); color, background-color, border-color, outline-color, text-d 0.3s cubic-bezier(0.4, 0, 0.2, 1) (5); transform 0.9s cubic-bezier(0.22, 1, 0.36, 1) (7); transform, background-color, box-shadow 0.5s, 0.5s, 0.5s cubic-bezier(0.22, 1, 0.36, 1), cubic-be (6). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Get started

**main**

- QR + NFC for cafés and restaurants
- One tap
- .
- Everything
- connected.
- Digital menu
- Wi-Fi
- Directions
- Opening hours
- Google reviews
- Private feedback
- Call & WhatsApp
- Socials
- Start 30-day free trial
- No credit card · Cancel anytime
- Open until 11 PM
- Lantern Lane Café
- Café · Lahore
- Slow mornings, karak chai and all-day breakfast on Garden Road.
- GOOD AFTERNOON · LUNCH TIME
- Explore the menu
- 6 dishes · 3 categories
- +4
- Wi-Fi
- LanternLane-Guest
- Map
- Lahore
- Feedback
- Private
- Reviews
- Google
- Featured menu
- See all
- Garden Caesar Salad
- Romaine, parmesan, croutons
- PKR 1,248
- 1,560
- −20%
- Mains
- Karak Chai
- Cardamom, slow-brewed
- PKR 350
- Drinks
- Opening hours
- Today 9 AM – 11 PM
- Contact
- Phone · Email · Website
- Powered by
- MOOKO
- Lantern Lane Café
- Menu · 6 dishes
- Open now
- Search dishes
- All
- Breakfast
- Mains
- Drinks
- Featured
- Garden Caesar Salad
- PKR 1,248
- 1,560
- −20%
- Iced Spanish Latte
- PKR 790
- Karak Chai
- PKR 350
- Breakfast
- 2
- Masala Omelette Toast
- Two eggs, green chilli, sourdough
- PKR 850
- Chicken Tikka Sandwich
- Mint mayo, pickled onion
- PKR 1,150
- Mains
- 2
- Garden Caesar Salad
- Romaine, parmesan, croutons
- PKR 1,248
- 1,560
- −20%
- Chicken Corn Soup
- Slow-cooked, white pepper
- PKR 690
- Sold out
- Drinks
- 2
- Iced Spanish Latte
- Double shot, condensed milk
- PKR 790
- Karak Chai
- Cardamom, slow-brewed
- PKR 350
- Guest Wi-Fi
- Connect without asking the staff
- Network
- LanternLane-Guest
- Password
- ••••••••••
- Copy password
- Password copied
- Welcome to
- Lantern Lane
- Café
- Real guest page preview
- · sample café
- Menu
- Wi-Fi
- Directions
- Hours
- Google reviews
- Private feedback
- QR
- NFC
- Menu
- Wi-Fi
- Directions
- Hours
- Google reviews
- Private feedback
- QR
- NFC
- From the founder
- Sometimes, even asking for the Wi-Fi password feels uncomfortable; let alone telling a restaurant that something isn't right. That's why I created Mooko: to make every guest feel heard, without having to say a word.
- ZJ
- Zyn Jafri
- Founder of Mooko
- Why Mooko
- Small moments that cost you guests.
- Three things every café owner knows, and how Mooko fixes each.
- 01
- Guests ask staff for the Wi-Fi.
- Every table, every shift.
- Mooko fix:
- Wi-Fi in one tap
- 02
- Unhappy guests stay quiet.
- Then they tell the internet.
- Mooko fix:
- Private feedback, straight to you
- 03
- Printed menus go out of date.
- Prices change, paper doesn't.
- Mooko fix:
- Update once, live everywhere
- How it works
- Ready before the lunch rush.
- No hardware to buy and nothing for guests to install. Three steps, one afternoon.
- 1
- STEP 1 OF 3
- Register.
- Two minutes. Your page goes live with a 30‑day free trial.
- mooko.app/register
- Register your restaurant
- Restaurant name
- Lantern Lane Café
- City
- Lahore
- Create my page
- Live
- mooko.app/b/lantern-lane
- About 2 minutes
- 2
- STEP 2 OF 3
- Add your menu and details.
- Logo, dishes, opening hours, Wi-Fi and links.
- mooko.app/dashboard/menu
- Menu
- Add dish
- Breakfast
- Mains
- Drinks
- Masala Omelette Toast
- PKR 850
- Garden Caesar Salad
- PKR 1,248
- Chicken Corn Soup
- PKR 690
- Wi-Fi
- Opening hours
- WhatsApp
- Under an hour
- 3
- STEP 3 OF 3
- Place your codes.
- Print QR table cards or write any NFC sticker.
- Lantern Lane Café
- Table 4
- Scan for menu & Wi-Fi
- Tap here
- Print and place
- Guest page
- Everything a guest reaches for.
- One page in their phone's browser. Nothing to install.
- Digital menu
- Search, categories, photos, discounts and sold-out labels.
- All
- Breakfast
- Mains
- Drinks
- Masala Omelette Toast
- PKR
- 850
- Chicken Tikka Sandwich
- PKR
- 1,150
- Garden Caesar Salad
- −20%
- PKR
- 1,248
- was
- 1,560
- Chicken Corn Soup
- Sold out
- PKR
- 690
- Wi-Fi in one tap
- No more asking staff for the password.
- Network
- LanternLane-Guest
- ••••••••••
- Copy password
- Directions and contact
- Maps, call or WhatsApp, one tap each.
- Lantern Lane Café
- 12 Garden Road, Lahore
- Maps
- Call
- WhatsApp
- Opening hours
- A live open or closed status, in your time zone.
- Open now
- Today 9 AM – 11 PM
- Feedback inbox
- New
- Service
- Space
- Guest name and phone number included
- WhatsApp
- Call
- Private feedback
- Hear it before the internet does.
- Guests rate, pick what stood out and leave a note. Only your team reads it.
- Reply the same day.
- Each note includes the guest's name and number, for WhatsApp or a call.
- Every guest sees your Google review button.
- Whatever they rated. We never filter who is asked.
- Owner dashboard
- Run it from one calm dashboard.
- See what guests use, update the menu, print codes and bring your team in.
- mooko.app/dashboard/analytics
- Analytics
- 7 days
- 30 days
- 90 days
- Visitors
- 1,284
- Scans
- 932
- Menu views
- 1,047
- Wi-Fi shown
- 418
- Sample data for a fictional café
- Dashboard
- Chicken Corn Soup
- Sold out
- Guest page
- Chicken Corn Soup
- Sold out
- Mark a dish sold out. Guests see it the next time the menu loads.
- Menu editor
- Mark dishes sold out, hidden or featured in a tap.
- QR & NFC codes
- One per table, counter or door. See which is scanned most.
- Feedback inbox
- Every note with the guest's name and number. Reply on WhatsApp.
- Guest analytics
- Visitors, scans, menu views, Wi-Fi and review taps over 7, 30 or 90 days.
- Team & branches
- Owners, managers and staff, each with the right access.
- Live preview
- See your guest page update as you edit.
- Pricing
- Simple plans in PKR.
- Every plan starts with a 30‑day free trial. No setup fee, cancel anytime.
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
- Try it free for 30 days.
- No credit card · Cancel anytime
- Start free trial
- Ask on WhatsApp
- FAQ
- Questions owners ask.
- Short answers. Anything else, ask us on WhatsApp.
- Do guests need an app?
- Do I need special hardware?
- Is feedback published?
- How do I pay?
- What happens after the free trial?
- Can my staff use it?
- Get started
- Your guest page, live today.
- Start free trial
- 30‑day free trial, no credit card. Questions first? Message us.
- Ask on WhatsApp
- <support WhatsApp number>
- (opens WhatsApp)
- Email us
- support@mooko.app
- No setup fee
- Cancel anytime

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

- Questions? WhatsApp us
- Close
- No. Your page opens in any phone browser.
- We usually reply the same day
- Talk to us.
- Questions about Mooko, pricing or setup? Pick the quickest way.
- Email
- or send a message
- Your name
- Restaurant (optional)
- How can we help?
- Leave this empty
- Send message
- What's new.
- Recent improvements for restaurants and their guests.
- 10 December 2026
- Website
- A new mooko.app
- A clearer home page that shows the guest page, the dashboard and pricing in one place.
- The home page now walks through what a guest sees after a tap: the menu, Wi-Fi, directions, opening
- Pricing is shown in PKR straight from our plans, and every plan still starts with a 30-day free tria
- 8 December 2026
- Swipe down to close
- Wi-Fi, directions and feedback sheets on the guest page now close with a swipe.
- Bottom sheets on the guest page follow your finger and close when you swipe them down, like native a
- Motion is reduced automatically when a phone asks for less motion.
- 3 December 2026
- Billing
- Free trial and PKR billing
- New restaurants get 30 days free, then pay by bank transfer or mobile wallet.
- Every new restaurant page goes live with a 30-day free trial. No credit card is needed.
- To continue, choose a plan in Billing, pay by bank transfer or mobile wallet and upload the receipt.
- Password copied
- Enter your name.
- Enter a valid email address.
- Tell us a little more (at least 10 characters).

**aria-labels**: `a: Mooko home`, `nav: Main`, `button: Open menu`, `ul: On your page`, `div: Sample menu categories`, `ul: Plans`, `nav: Product`, `nav: Company`, `nav: Legal`, `a: Chat on WhatsApp`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "Mooko", "Mooko"

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Mooko home | link | header | always | navigates to `/` | 91×26 | 91×26 |
| Get started | link | header | always | navigates to `/register` | 134×40 | 134×40 |
| Open menu | button | header | always | opens the phone menu dialog (state menu-open) | 44×44 | hidden |
| Start 30-day free trial | link | main | always | navigates to `/register` | 350×52 | 245×52 |
| All | tab | main | always | demo tab in the sample guest page: filters the six sample dishes (`home-client.tsx` `MenuTabs`, WAI-ARIA tabs: arrows, Home/End) | 51×44 | 51×44 |
| Breakfast | tab | main | always | demo tab in the sample guest page: filters the six sample dishes (`home-client.tsx` `MenuTabs`, WAI-ARIA tabs: arrows, Home/End) | 101×44 | 101×44 |
| Mains | tab | main | always | demo tab in the sample guest page: filters the six sample dishes (`home-client.tsx` `MenuTabs`, WAI-ARIA tabs: arrows, Home/End) | 76×44 | 76×44 |
| Drinks | tab | main | always | demo tab in the sample guest page: filters the six sample dishes (`home-client.tsx` `MenuTabs`, WAI-ARIA tabs: arrows, Home/End) | 79×44 | 79×44 |
| Copy password | button | main | always | copies the sample café's Wi-Fi password to the clipboard and shows "Password copied" for 1.8 s; if the clipboard is blocked nothing changes (`home-client.tsx:140-167`) | 278×48 | 380×48 |
| Start free trial on Starter | link | main | always | navigates to `/register` | 239×48 | 315×48 |
| Start free trial on Growth | link | main | always | navigates to `/register` | 239×48 | 315×48 |
| Start free trial | link | main | always | navigates to `/register` | 302×48 | 158×48 |
| Ask on WhatsApp | link | main | always | navigates to `https://wa.me/<support WhatsApp number>?text=Hi%20Mooko%2C%20I%20have%20a%20question%20about%20my%20restaurant.` (new tab) | 302×48 | 216×48 |
| Do guests need an app? | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 350×92 | 635×92 |
| Do I need special hardware? | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 350×92 | 635×92 |
| Is feedback published? | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 350×92 | 635×92 |
| How do I pay? | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 350×92 | 635×92 |
| What happens after the free trial? | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 350×92 | 635×92 |
| Can my staff use it? | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 350×92 | 635×92 |
| Ask on WhatsApp <support WhatsApp number> (opens WhatsApp) | link | main | always | navigates to `https://wa.me/<support WhatsApp number>?text=Hi%20Mooko%2C%20I%20have%20a%20question%20about%20my%20restaurant.` (new tab) | 350×77 | 376×79 |
| Email us support@mooko.app | link | main | always | navigates to `mailto:support@mooko.app` | 350×77 | 376×79 |
| How it works | link | footer | always | navigates to `/#how-it-works` | 92×44 | 116×40 |
| Guest page | link | footer | always | navigates to `/#features` | 82×44 | 82×44 |
| Owner dashboard | link | footer | always | navigates to `/#dashboard` | 127×44 | 127×44 |
| Pricing | link | footer | always | navigates to `/pricing` | 49×44 | 49×44 |
| Add to home screen (optional) | link | footer | always | navigates to `/install` | 215×44 | 206×45 |
| FAQ | link | footer | always | scrolls to #faq | 29×44 | 29×44 |
| Updates | link | footer | always | opens the Updates panel (`#updates`, `updates-sheet.tsx`; state updates-open) | 59×44 | 59×44 |
| Contact | link | footer | always | opens the contact panel (`#contact`) | 56×44 | 82×40 |
| Register your restaurant | link | footer | always | navigates to `/register` | 170×44 | 170×44 |
| Restaurant sign in | link | footer | always | navigates to `/login` | 127×44 | 127×44 |
| Privacy Policy | link | footer | always | navigates to `/privacy` | 99×44 | 99×44 |
| Terms of Service | link | footer | always | navigates to `/terms` | 121×44 | 121×44 |
| Features | link | header | 1440 only | navigates to `/#features` | hidden | 87×40 |
| Pricing | link | header | 1440 only | navigates to `/#pricing` | hidden | 75×40 |
| Sign in | link | header | 1440 only | navigates to `/login` | hidden | 74×40 |
| Contact us about the Chain plan | link | main | 1440 only | navigates to `#contact` | hidden | 315×48 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); FAQ items are native `<details>`/`<summary>` (Enter/Space toggle); the phone menu and contact panel are Radix dialogs (Esc closes, focus trapped and returned).

## 7. Forms

**Contact panel** (part of `MarketingShell`, on every marketing page; opens when the URL hash becomes `#contact`, `contact-sheet.tsx:16-38`). Form `src/features/marketing/contact-form.tsx:55-81`, action `src/features/marketing/contact.ts`:

| Field | Type | Required | Rule and message (server, Zod) | Max | Autofill |
|---|---|---|---|---|---|
| `name` "Your name" | text | yes | 2-120 chars: "Enter your name." / "Name is too long." | 120 | name |
| `email` "Email" | email | yes | shared `emailSchema`: trimmed, lower-cased, ≤254, valid, not `.invalid`: "Enter a valid email address." | 254 | email |
| `restaurantName` "Restaurant (optional)" | text | no | ≤120: "Too long." | 120 | organization |
| `message` "How can we help?" | textarea, 4 rows, placeholder "Tell us a little about your restaurant or question." | yes | 10-2000: "Tell us a little more (at least 10 characters)." / "Message is too long." | 2000 (also `maxLength` on the field) | — |
| `phone`, `city` | not in the form | no | server accepts them (phone normalised to E.164: "Enter a valid phone number, e.g. 0300 1234567.") | — | — |
| honeypot | hidden | must be empty | a filled honeypot gets the normal success screen and nothing is stored | — | — |
| Turnstile | widget | only when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is set | failure → `CAPTCHA_FAILED` message | — | — |

Other messages: "Check the highlighted fields." (field errors), "You've sent a few messages already. Please try again later." (5 per hour per IP, 3 per hour per email), "Messages can't be sent right now. Email support@mooko.app instead." (no service-role key), "We couldn't send your message. Please try again." (insert failed). Success replaces the form with "Thanks, we got your message." (`contact-form.tsx:23-28`). Typed values are echoed back on error so nothing is lost.

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | / | One tap . Everything connected. | [default-320.webp](../screenshots/public/home/default-320.webp) (scaled 0.8, original 15845px tall), [default-390.webp](../screenshots/public/home/default-390.webp) (scaled 0.8, original 15135px tall), [default-768.webp](../screenshots/public/home/default-768.webp) (scaled 0.8, original 13368px tall), [default-1440.webp](../screenshots/public/home/default-1440.webp) (scaled 0.64, original 11665px tall) |
| intro | 390, 1440 | 200 / (screenshot 450 ms after DOMContentLoaded) | One tap . Everything connected. | [intro-390.webp](../screenshots/public/home/intro-390.webp), [intro-1440.webp](../screenshots/public/home/intro-1440.webp) |
| menu-open | 390 | 200 / | One tap . Everything connected. | [menu-open-390.webp](../screenshots/public/home/menu-open-390.webp) |
| sticky-cta | 390 | 200 / | One tap . Everything connected. | [sticky-cta-390.webp](../screenshots/public/home/sticky-cta-390.webp) |
| faq-open | 390, 1440 | 200 / | One tap . Everything connected. | [faq-open-390.webp](../screenshots/public/home/faq-open-390.webp), [faq-open-1440.webp](../screenshots/public/home/faq-open-1440.webp) |
| flags-off | 390, 1440 | 200 / | One tap . Everything connected. | [flags-off-390.webp](../screenshots/public/home/flags-off-390.webp) (scaled 0.8, original 15135px tall), [flags-off-1440.webp](../screenshots/public/home/flags-off-1440.webp) (scaled 0.64, original 11665px tall) |
| contact-open | 390, 1440 | 200 / | One tap . Everything connected. | [contact-open-390.webp](../screenshots/public/home/contact-open-390.webp), [contact-open-1440.webp](../screenshots/public/home/contact-open-1440.webp) |
| updates-open | 390, 1440 | 200 / | One tap . Everything connected. | [updates-open-390.webp](../screenshots/public/home/updates-open-390.webp), [updates-open-1440.webp](../screenshots/public/home/updates-open-1440.webp) |
| contact-errors | 390, 1440 | 200 / | One tap . Everything connected. | [contact-errors-390.webp](../screenshots/public/home/contact-errors-390.webp), [contact-errors-1440.webp](../screenshots/public/home/contact-errors-1440.webp) |

| State | What shows | Source |
|---|---|---|
| contact sent | "Thanks, we got your message." panel (not submitted here: it would write a contact request) | code `contact-form.tsx:23-28` |
| loading | Root `src/app/loading.tsx`: `/logo/loader.svg` 80px centred, sr-only "Loading" (route transitions only) | code |
| empty / one item / full | not applicable: no list data | code |
| error | Root `src/app/error.tsx` → `RouteError`; root layout failure → `global-error.tsx` "Something went wrong" / "Mooko couldn't load. Check your connection and try again." with "Try again" and "Homepage" (not rendered: no way to make it fail without changing code) | code |
| offline | Not stored by the service worker; navigation offline shows `/offline` (see offline.md, served-by-worker state) | code `public/sw.js:167-168`, browser |
| no permission / trial ended / suspended | not applicable: public page, no account state | code |

## 9. Data in

Pricing section: `getPublicPlans()` (`src/features/marketing/queries.ts:22-30`): `plans` id, slug, name, description, price_minor, billing_period, limits, contact_sales, is_featured where `is_active`, ordered by `sort_order`; `"use cache"` with `cacheLife("hours")` and tag `public-plans`. Everything else is static copy (`src/components/marketing/home.tsx`, `src/config/site.ts`). The page is prerendered: `s-maxage=3600, stale-while-revalidate=82800`.

## 10. Data out and side effects

Contact form: insert into `contact_requests` (name, email, phone, restaurant_name, city, message) with the service-role client after the checks above (`contact.ts`); rate-limit rows in `app.rate_limits`. **No email is sent**: the request appears in the Super Admin inbox. No analytics event, no audit entry.

## 11. Roles

Everyone sees the same page; there is no role check.

## 12. Accessibility

Heading order (390): h1 "One tap . Everything connected." → h2 "From the founder" (screen-reader only) → h2 "Small moments that cost you guests." → h3 "Guests ask staff for the Wi-Fi." → h3 "Unhappy guests stay quiet." → h3 "Printed menus go out of date." → h2 "Ready before the lunch rush." → h3 "Register." → h3 "Add your menu and details." → h3 "Place your codes." → h2 "Everything a guest reaches for." → h3 "Digital menu" → h3 "Wi-Fi in one tap" → h3 "Directions and contact" → h3 "Opening hours" → h2 "Hear it before the internet does." → h3 "Reply the same day." → h3 "Every guest sees your Google review button." → h2 "Run it from one calm dashboard." → h3 "Menu editor" → h3 "QR & NFC codes" → h3 "Feedback inbox" → h3 "Guest analytics" → h3 "Team & branches" → h3 "Live preview" → h2 "Simple plans in PKR." → h3 "Starter" → h3 "Growth" → h3 "Chain" (not visible) → h2 "Questions owners ask." → h2 "Your guest page, live today.".

Landmarks: header, main, section "One tap . Everything connected.", section "From the founder", section "Small moments that cost you guests.", section "Ready before the lunch rush.", section "Everything a guest reaches for.", section "Hear it before the internet does.", section "Run it from one calm dashboard.", section "Simple plans in PKR.", section "Questions owners ask.", section "Your guest page, live today.", footer, nav "Product", nav "Company", nav "Legal".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Mooko home | outline 1px #111111 @0.5 |
| 2 | a | Get started | outline 2px #111111 |
| 3 | button | Open menu | outline 2px #111111 |
| 4 | a | Start 30-day free trial | outline 2px #111111 |
| 5 | button | All | outline 2px #C2EC69 @0.974192 |
| 6 | button | Copy password | outline 2px #111111 @0.960316 |
| 7 | a | Start free trial on Starter | shadow #111111 @0.5 0px 0px 0px 3px, |
| 8 | a | Start free trial on Growth | shadow #111111 @0.5 0px 0px 0px 3px, |
| 9 | a | Contact us about the Chain plan | shadow #111111 @0.5 0px 0px 0px 3px, |
| 10 | a | Start free trial | outline 2px #111111 |
| 11 | a | Ask on WhatsApp | outline 2px #111111 |
| 12 | summary | Do guests need an app? | outline 2px #111111 |
| 13 | summary | Do I need special hardware? | outline 2px #111111 |
| 14 | summary | Is feedback published? | outline 2px #111111 |
| 15 | summary | How do I pay? | outline 2px #111111 |
| 16 | summary | What happens after the free trial? | outline 2px #111111 |
| 17 | summary | Can my staff use it? | outline 2px #111111 |
| 18 | a | Start free trial | outline 2px #111111 |
| 19 | a | Ask on WhatsApp <support WhatsApp number> (opens WhatsApp) | outline 2px #111111 |
| 20 | a | Email us support@mooko.app | outline 2px #111111 |
| 21 | a | How it works | outline 2px #111111 |
| 22 | a | Guest page | outline 2px #111111 |
| 23 | a | Owner dashboard | outline 2px #111111 |
| 24 | a | Pricing | outline 2px #111111 |
| 25 | a | Add to home screen (optional) | outline 2px #111111 |
| 26 | a | FAQ | outline 2px #111111 |
| 27 | a | Updates | outline 2px #111111 |
| 28 | a | Contact | outline 2px #111111 |
| 29 | a | Register your restaurant | outline 2px #111111 |
| 30 | a | Restaurant sign in | outline 2px #111111 |
| 31 | a | Privacy Policy | outline 2px #111111 |
| 32 | a | Terms of Service | outline 2px #111111 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.91 | yes | #6B6B6B (--muted-foreground) | #F3F8E4 (hard-coded) | 17px / 400 | No hardware to buy and nothing for guests to insta | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 14px / 500 | No credit card · Cancel anytime | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 14px / 400 | Founder of Mooko | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 17px / 400 | One page in their phone's browser. Nothing to inst | 2 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Every plan includes: your restaurant page, digital | 1 |
| 5.13 | yes | #8F8F8F (hard-coded) | #1F1F1F (hard-coded) | 12px / 400 | was 1,560 | 2 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | · sample café | 2 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 17px / 400 | Three things every café owner knows, and how Mooko | 6 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 16px / 400 | Maps, call or WhatsApp, one tap each. | 4 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | 12 Garden Road, Lahore | 21 |

Controls under 44px in either dimension at 390: "Mooko home" 91×26, "Get started" 134×40, "FAQ" 29×44 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page; client islands: `SiteIntro` (inline script), `StickyCta`, `OffscreenPause` (pauses offscreen animations), `ContactSheet`/`ContactForm`, the header menu, `StandaloneRedirect`.

Largest contentful paint (local build, no throttling, first load): 390px 336 ms on span "connected."; 1440px 856 ms on span "connected.".

Largest scripts loaded (encoded KB): 3kqf5rgt-f3yz.js 81, 3bpfh95c-ol_i.js 72, 04aikeb2p1c_n.js 36, 0sr43olfo6l6t.js 35, 29f-0ek93s6-4.js 28, 36iqzvxb4eamb.js 26.

## 14. Tests

`tests/e2e/marketing.spec.ts` (sections present, one h1, no overflow; old URLs redirect to sections; navigation incl. phone menu; pricing shows active DB plans; contact validation and inbox), `tests/e2e/responsive.spec.ts` (no horizontal scroll on public pages per width), `tests/e2e/security-headers.spec.ts`, `tests/e2e/visual.spec.ts` (screenshot comparisons); `tests/e2e/pwa.spec.ts` (manifest link). Not covered: intro animation timing, sticky CTA visibility rules, contact rate limits.

## 15. Known issues and open questions

- The "Sign in" link is hidden below 640px in the header; on phones it is only in the menu dialog and footer (04-navigation.md).
- `/about` redirects to `/#about`, but no element has `id="about"` (04-navigation.md).
