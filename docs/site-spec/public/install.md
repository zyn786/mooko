# Install the app

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/install` | public | complete | 2026-12-18 | all V2 flags on (port 3100) | anonymous |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/install/page.tsx`, client guide `src/app/install/install-guide.tsx` | code |
| Layout | `src/components/marketing/blocks.tsx:30` `MarketingShell` (header, footer, contact panel, scroll reveal) | code |
| Who can open it | anyone; linked from the dashboard install card | code |
| Title | "Install Mooko on your phone · Mooko" | browser |
| Description | "Add Mooko to your phone's home screen on iPhone or Android. No app store needed." | browser |
| Canonical | https://www.mooko.app/install | browser |
| Robots | none (indexable) | browser |
| Social image | https://www.mooko.app/og/mooko-install.png | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | s-maxage=31536000 | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Explain how to add Mooko to a home screen on the visitor's device, with the browser's own install prompt where offered.

|  |  |
|---|---|
| Arrives from | dashboard `InstallCard` ("How to install" / "Show me how (iPhone)"), footer "Add to home screen (optional)" |
| Exits | header/footer links only |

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

`PageIntro` (eyebrow "Install the app", h1 "Mooko on your home screen."), the guide (status card or one-tap card, device tabs, numbered steps), then "Why install it" with three benefit cards (one column on phones, three from 640px) and a lime-tint note.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 3378px | none | sticky header 320×69px top 0px z40 | [default-320.webp](../screenshots/public/install/default-320.webp) |
| 390px | 3252px | none | sticky header 390×69px top 0px z40 | [default-390.webp](../screenshots/public/install/default-390.webp) |
| 768px | 2345px | none | sticky header 768×69px top 0px z40 | [default-768.webp](../screenshots/public/install/default-768.webp) |
| 1440px | 2275px | none | sticky header 1440×69px top 0px z40 | [default-1440.webp](../screenshots/public/install/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/69 | header @0/69 |
| main @69/2127 | nav "Main" @10/48 |
| section "How to install" @374/592 | main @69/1537 |
| section[tabpanel] "Computer" #_R_29bsnnb_-panel @430/472 | section "How to install" @416/496 |
| section "Faster to open, nothing to download." @966/1231 | section[tabpanel] "Computer" #_R_29bsnnb_-panel @472/360 |
| footer @2196/1055 | section "Faster to open, nothing to download." @912/695 |
| nav "Product" @2360/253 | footer @1606/669 |
| nav "Company" @2653/253 | nav "Product" @1671/256 |
| nav "Legal" @2946/121 | nav "Company" @1671/256 |
|  | nav "Legal" @1671/256 |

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
| body | Get started Install the app Mooko on you | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×3252 |
| main | Install the app Mooko on your home scree | Inter 15px/22.5px 400 (1440: 16px/24px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 390×2127 |
| h1 | Mooko on your home screen. | Plus Jakarta Sans 40px/42.4px 800 ls -1.6px (1440: 64px/65.28px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×85 |
| h2 | Computer · Chrome or Edge | Plus Jakarta Sans 24px/32px 800 ls -0.72px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 302×64 |
| bodyText | Install the app | Inter 13px/16.9px 600 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 999px | 4px 12px 4px 10px | rgba(17, 17, 17, 0.12) 0px 0px 0px 1px inset | 124×30 |
| mutedText | At the right end of the address bar. | Inter 15px/22px 400 (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 182×44 |
| primaryButton | Computer | Inter 15px/22px 500 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 1px solid #111111 (brand black / --foreground) | 3.35544e+07px | 0px 14px | none | 101×36 |
| outlineButton | iPhone | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 14px | none | 79×36 |
| headerBar | Get started | Inter 15px/22.5px 400 | #111111 (brand black / --foreground) | #F7F7F5 @0.96 (hard-coded) | none | 0px | 0px | none | 390×69 |
| footer | One tap. Everything connected. Product H | Inter 15px/22.5px 400 (1440: 16px/24px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #000000 @0.08 (hard-coded) | 0px | 0px | none | 390×1055 |
| tab | iPhone | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 14px | none | 79×36 |
| badge | This device | Inter 13px/18px 700 (1440: 12px/16px) | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 3.35544e+07px | 4px 12px | none | 97×26 |

Icons (lucide, rendered size, count at 390): arrow-right 14px ×1, monitor-down 20px ×1, maximize 20px ×1, house 20px ×1, zap 20px ×1, info 20px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 91x26 | "Mooko" | lazy |
| img | /logo/logo-static.svg | 512x146 | 84x24 | "Mooko" | lazy |
| img | /logo/logo-static.svg | 512x146 | 424x121 | "Mooko" | lazy |

Motion at 390 (computed after load): `p.ed-up.ed-label` ed-up 0.9s cubic-bezier(0.22, 1, 0.36, 1) ×1; `h1.ed-up.ed-h2.mt-4` ed-up 0.9s cubic-bezier(0.22, 1, 0.36, 1) ×1 delay 0.08s; `div.ed-up.mx-auto.mt-5` ed-up 0.9s cubic-bezier(0.22, 1, 0.36, 1) ×1 delay 0.16s. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (1); color, background-color 0.3s, 0.3s cubic-bezier(0.22, 1, 0.36, 1), cubic-be (13); transform, translate, scale, rotate 0.3s cubic-bezier(0.4, 0, 0.2, 1) (1); color, background-color, border-color, outline-color, text-d 0.15s cubic-bezier(0.4, 0, 0.2, 1) (3). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Get started

**main**

- Install the app
- Mooko on your home screen.
- Open Mooko like an app, straight from your phone. It takes less than a minute.
- iPhone
- Android
- Computer
- Computer · Chrome or Edge
- This device
- 1
- Open mooko.app in Chrome or Edge.
- 2
- Click the install icon.
- At the right end of the address bar.
- 3
- Click “Install”.
- Mooko opens in its own window.
- Why install it
- Faster to open, nothing to download.
- Full screen
- Opens like an app, without the browser bars.
- One tap away
- Sits on your home screen next to your other apps.
- No app store
- Nothing to download from a store, and it updates itself.
- Installing is optional. Mooko works the same in any browser, and guests never need to install anything to see a restaurant's page.
- Installed Mooko still needs an internet connection to load menus and save changes. You'll be told when you're offline, and nothing is sent until you're back online.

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

- iPhone and iPad · Safari
- Open mooko.app in Safari.
- Tap the Share button.
- The square with an arrow, at the bottom of the screen (top right on iPad).
- Scroll down and tap “Add to Home Screen”.
- Tap “Add”.
- Mooko appears on your home screen.
- Android · Chrome or Samsung Internet
- Open mooko.app in Chrome or Samsung Internet.
- Open the browser menu.
- ⋮ at the top right in Chrome, ≡ at the bottom in Samsung Internet.
- Tap “Install app” or “Add to Home screen”.
- Confirm.
- Mooko appears with your other apps.

**aria-labels**: `a: Mooko home`, `nav: Main`, `button: Open menu`, `section: How to install`, `div: Choose your device`, `nav: Product`, `nav: Company`, `nav: Legal`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", "Mooko"

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Mooko home | link | header | always | navigates to `/` | 91×26 | 91×26 |
| Get started | link | header | always | navigates to `/register` | 134×40 | 134×40 |
| Open menu | button | header | always |  | 44×44 | hidden |
| iPhone | tab | main | always | tab: switches the step list (`Tabs`, `onChange → setPicked`) | 79×36 | 76×36 |
| Android | tab | main | always | tab: switches the step list (`Tabs`, `onChange → setPicked`) | 87×36 | 83×36 |
| Computer | tab | main | always | tab: switches the step list (`Tabs`, `onChange → setPicked`) | 101×36 | 97×36 |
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

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); device tabs are the shared `Tabs` (arrow keys move between tabs).

## 7. Forms

not applicable

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /install | Mooko on your home screen. | [default-320.webp](../screenshots/public/install/default-320.webp), [default-390.webp](../screenshots/public/install/default-390.webp), [default-768.webp](../screenshots/public/install/default-768.webp), [default-1440.webp](../screenshots/public/install/default-1440.webp) |
| iphone | 390 | 200 /install | Mooko on your home screen. | [iphone-390.webp](../screenshots/public/install/iphone-390.webp) |
| android | 390 | 200 /install | Mooko on your home screen. | [android-390.webp](../screenshots/public/install/android-390.webp) |
| tab-computer | 390 | 200 /install | Mooko on your home screen. | [tab-computer-390.webp](../screenshots/public/install/tab-computer-390.webp) |

| State | What shows | Source |
|---|---|---|
| loading | Root `src/app/loading.tsx`: `/logo/loader.svg` 80px centred, sr-only "Loading" (route transitions only) | code |
| empty / one item / full | not applicable: no list data | code |
| error | Root `src/app/error.tsx` → `RouteError`; root layout failure → `global-error.tsx` "Something went wrong" / "Mooko couldn't load. Check your connection and try again." with "Try again" and "Homepage" (not rendered: no way to make it fail without changing code) | code |
| offline | Not stored by the service worker; navigation offline shows `/offline` (see offline.md, served-by-worker state) | code `public/sw.js:167-168`, browser |
| no permission / trial ended / suspended | not applicable: public page, no account state | code |
| installed / just installed | lime card "Mooko is installed on this device." / "Open it from your home screen any time." (not rendered: needs a real install) | code `install-guide.tsx` |
| native prompt available | black card "Install in one tap" / "Your browser can add Mooko for you." with a lime button (not rendered: headless Chromium does not fire `beforeinstallprompt`) | code |
| device detected | default tab = detected platform with a "This device" badge (iPhone and Android user agents: states iphone, android; desktop Chromium: "Computer") | code, browser |

## 9. Data in

Device state from `installStore` (`src/components/pwa/install-store.ts`): user agent (iPhone/iPad incl. iPadOS desktop UA with touch), `beforeinstallprompt`, `display-mode: standalone`. No server data.

## 10. Data out and side effects

not applicable (the page writes nothing)

## 11. Roles

Everyone sees the same page; there is no role check.

## 12. Accessibility

Heading order (390): h1 "Mooko on your home screen." → h2 "Computer · Chrome or Edge" → h2 "Faster to open, nothing to download.".

Landmarks: header, main, section "How to install", section "Computer", section "Faster to open, nothing to download.", footer, nav "Product", nav "Company", nav "Legal".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Mooko home | outline 1px #111111 @0.5 |
| 2 | a | Get started | outline 2px #111111 |
| 3 | button | Open menu | outline 2px #111111 |
| 4 | button | Computer | outline 2px #111111 |
| 5 | a | How it works | outline 2px #111111 |
| 6 | a | Guest page | outline 2px #111111 |
| 7 | a | Owner dashboard | outline 2px #111111 |
| 8 | a | Pricing | outline 2px #111111 |
| 9 | a | Add to home screen (optional) | outline 2px #111111 |
| 10 | a | FAQ | outline 2px #111111 |
| 11 | a | Updates | outline 2px #111111 |
| 12 | a | Contact | outline 2px #111111 |
| 13 | a | Register your restaurant | outline 2px #111111 |
| 14 | a | Restaurant sign in | outline 2px #111111 |
| 15 | a | Privacy Policy | outline 2px #111111 |
| 16 | a | Terms of Service | outline 2px #111111 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 18px / 400 | Open Mooko like an app, straight from your phone. | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | At the right end of the address bar. | 2 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Opens like an app, without the browser bars. | 16 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | © Mooko · Made for cafés and restaurants in Pakist | 1 |
| 10.25 | yes | #33401A (hard-coded) | #F3F8E4 (hard-coded) | 15px / 400 | Installing is optional. Mooko works the same in an | 2 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 700 | This device | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 13px / 600 | Install the app | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 40px / 800 | Mooko on your home screen. | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 500 | Open mooko.app in Chrome or Edge. | 3 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 14px / 600 | Get started | 1 |

Controls under 44px in either dimension at 390: "Mooko home" 91×26, "Get started" 134×40, "iPhone" 79×36, "Android" 87×36, "Computer" 101×36, "FAQ" 29×44 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 196 ms on h2#install-steps "Computer · Chrome or Edge"; 1440px 216 ms on h2#install-steps "Computer · Chrome or Edge".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 159uqo7mb-fgu.js 43, 0sr43olfo6l6t.js 35, 29f-0ek93s6-4.js 28, 36iqzvxb4eamb.js 26, 02z0i5u8d6k87.js 25.

## 14. Tests

`tests/e2e/pwa.spec.ts` ("install page explains iPhone and Android installation"). Not covered: the one-tap and installed states.

## 15. Known issues and open questions

None found.
