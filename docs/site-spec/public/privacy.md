# Privacy Policy

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/privacy` | public | complete | 2026-12-18 | all V2 flags on (port 3100) | anonymous |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/privacy/page.tsx` (static copy in the file) | code |
| Layout | `src/components/marketing/blocks.tsx:30` `MarketingShell` (header, footer, contact panel, scroll reveal) | code |
| Title | "Privacy Policy · Mooko" | browser |
| Description | "What Mooko collects, why, and how we protect it." | browser |
| Canonical | https://www.mooko.app/privacy | browser |
| Robots | none (indexable) | browser |
| Social image | https://www.mooko.app/og/mooko-privacy.png | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | s-maxage=31536000 | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

State what Mooko collects from guests, members and restaurant teams, who processes it, how long it is kept and the choices people have.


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
| Guests visiting a restaurant page | #guests | main |  |
| Guests with a Mooko profile | #customer-profiles | main |  |
| Restaurant owners and teams | #owners | main |  |
| Who processes data for us | #processors | main |  |
| How long we keep data | #retention | main |  |
| Your choices | #your-choices | main |  |
| support@mooko.app | mailto:support@mooko.app | main |  |
| Email us | mailto:support@mooko.app | main |  |
| Ask on WhatsApp | https://wa.me/<support WhatsApp number>?text=Hi%20Mooko%2C%20I%20have%20a%20question%20about%20my%20restaurant. | main | new tab |
| Read our Terms of Service | /terms | main |  |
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

`PageIntro`, an "In short" card, then one section per h2 (see Copy).

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 7890px | none | sticky header 320×69px top 0px z40 | [default-320.webp](../screenshots/public/privacy/default-320.webp) |
| 390px | 6760px | none | sticky header 390×69px top 0px z40 | [default-390.webp](../screenshots/public/privacy/default-390.webp) |
| 768px | 4636px | none | sticky header 768×69px top 0px z40 | [default-768.webp](../screenshots/public/privacy/default-768.webp) |
| 1440px | 4391px | none | sticky header 1440×69px top 0px z40; sticky nav "On this page" 240×296px top 410px zauto | [default-1440.webp](../screenshots/public/privacy/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/69 | header @0/69 |
| main @69/5635 | nav "Main" @10/48 |
| section "Privacy Policy" @421/5283 | main @69/3653 |
| nav "On this page" @421/56 | section "Privacy Policy" @410/3312 |
| section "In short" @509/468 | nav "On this page" @410/296 |
| section "Guests visiting a restaurant page" #guests @1033/708 | section "In short" @410/302 |
| section "Guests with a Mooko profile" #customer-profiles @1797/2148 | section "Guests visiting a restaurant page" #guests @768/401 |
| section "Restaurant owners and teams" #owners @4001/330 | section "Guests with a Mooko profile" #customer-profiles @1226/1201 |
| section "Who processes data for us" #processors @4387/324 | section "Restaurant owners and teams" #owners @2483/195 |
| section "How long we keep data" #retention @4767/240 | section "Who processes data for us" #processors @2734/189 |
| section "Your choices" #your-choices @5063/156 | section "How long we keep data" #retention @2980/161 |
| aside @5275/297 | section "Your choices" #your-choices @3197/105 |
| footer @5704/1055 | aside @3358/200 |
| nav "Product" @5868/253 | footer @3722/669 |
| nav "Company" @6161/253 | nav "Product" @3787/256 |
| nav "Legal" @6454/121 | nav "Company" @3787/256 |
|  | nav "Legal" @3787/256 |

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
| body | Get started Legal Privacy Policy Mooko g | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×6760 |
| main | Legal Privacy Policy Mooko gives restaur | Inter 15px/22.5px 400 (1440: 16px/24px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 390×5635 |
| h1 | Privacy Policy | Plus Jakarta Sans 40px/42.4px 800 ls -1.6px (1440: 64px/65.28px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×42 |
| h2 | In short | Plus Jakarta Sans 24px/32px 800 ls -0.72px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 302×32 |
| bodyText | Legal | Inter 13px/16.9px 600 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 999px | 4px 12px 4px 10px | rgba(17, 17, 17, 0.12) 0px 0px 0px 1px inset | 70×30 |
| mutedText | Mooko gives restaurants a page with thei | Inter 18px/28px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×112 |
| limeButton | Email us | Inter 16px/24px 600 | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 3.35544e+07px | 0px 16px | none | 302×48 |
| outlineButton | Ask on WhatsApp | Inter 16px/24px 600 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 16px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 302×48 |
| textLink | support@mooko.app | Inter 16px/28px 500 | #111111 @0.8 (hard-coded) | #000000 @0 (transparent) | none | 0px | 0px | none | 161×20 |
| headerBar | Get started | Inter 15px/22.5px 400 | #111111 (brand black / --foreground) | #F7F7F5 @0.96 (hard-coded) | none | 0px | 0px | none | 390×69 |
| footer | One tap. Everything connected. Product H | Inter 15px/22.5px 400 (1440: 16px/24px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #000000 @0.08 (hard-coded) | 0px | 0px | none | 390×1055 |

Icons (lucide, rendered size, count at 390): arrow-right 14px ×1, chevron-down 20px ×1, check 14px ×5, mail 16px ×1, message-circle 16px ×1, arrow-right 16px ×1.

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
- Privacy Policy
- Mooko gives restaurants a page with their menu, Wi-Fi, location and a private feedback form. This policy explains what we collect and why.
- Last updated 17 December 2026
- On this page
- In short
- We don't sell personal data and we don't show ads.
- Guests don't need an account to see a restaurant's page.
- Feedback goes only to that restaurant. Comments are never published.
- A Mooko profile is optional, and you can delete it yourself at any time.
- You can ask us for a copy of your data, or to correct or delete it.
- Guests visiting a restaurant page
- You don't need an account. We set no advertising or tracking cookies. A cookie is set only if you choose to create a Mooko profile (below).
- To count visits, we store an anonymous daily code made from your network address and browser, scrambled with a secret key. It can't be turned back into your address and changes every day.
- If you send feedback, the restaurant receives your ratings, comment, name and phone number, so it can follow up with you. The restaurant's owners and managers can download this to their own records. Comments are never published.
- Your star rating may count toward the average rating shown on the restaurant's Mooko page. Only the average and the number of ratings are shown.
- Wi-Fi passwords are stored encrypted and shown only when you ask for them.
- Guests with a Mooko profile
- A profile is optional. Nothing below is stored unless you create one. Ordering from a table also creates one, with no name, number or email, so the restaurant can show you your order and give its loyalty stamp.
- One cookie on your browser, so we recognise you next time. It holds a random key, not your details, and lasts up to 400 days.
- The name, email and birthday you enter. For your birthday we keep only the day and month, never the year.
- Your WhatsApp number, if you confirm it. You confirm it by sending a code to Mooko's WhatsApp number; we read only the sender's number and the code, don't keep the message, and never message you back.
- If you confirm a number that already has a profile, for example from another phone, the two profiles are joined into one.
- Restaurants can't see your profile. If you agree to hear from a restaurant, that choice is recorded for that restaurant only, and you can withdraw it.
- Loyalty cards you get: for each restaurant, your stamps, rewards and when each was added or used. Staff see only your card's stamps and rewards when you show its code, never your name or number. Cards are separate per restaurant; stamps can't be moved between them.
- The days you open a restaurant's page, menu or your card there, and when you were first and last there. The restaurant sees only totals (how many guests, how many were new or came back, busiest hours), never who.
- Orders you place from a table: the restaurant, branch and table, what you ordered, your notes, the total and its progress (sent, preparing, served, paid or cancelled). Staff see the order and the table, never your profile. You pay at the counter; we never take payment details.
- If you turn on notifications, the address your browser gives us for delivering them. We use it to tell you about your order's progress, stamps and rewards, and for offers and reminders only from restaurants you said yes to (at most 2 a week, never at night). Turning notifications off, or deleting your profile, removes it.
- Offers and news a restaurant sends (broadcasts) reach you only if you said yes to that restaurant: as notifications, or by email if you also ticked “Offers by email” and saved an email address. The restaurant picks a group, such as guests who visited recently or have a birthday this month; it sees only how many guests got the message, never who. Every message has a one-tap way to stop them. They count toward the same limit of 2 a week and never arrive at night.
- You can delete your profile yourself on the profile page. Your details are erased at once on every browser you used. A restaurant's record of orders, stamps and rewards stays, with no name or number attached.
- Restaurant owners and teams
- Your name and email, used to sign you in with one-time codes and to send service emails.
- Restaurant details you enter (profile, menu, branches, opening hours, photos).
- A record of important account actions (an audit log) to keep accounts secure.
- A sign-in cookie that keeps you logged in. It is required for the dashboard to work.
- Who processes data for us
- We use trusted providers to run Mooko: database and sign-in hosting (Supabase), image hosting (Cloudinary), website hosting (Vercel), email delivery (Resend), WhatsApp messages you send to confirm your number (Meta) and delivering notifications to your browser (your browser maker's push service, such as Google, Apple or Mozilla). They process data only to provide their service to us.
- How long we keep data
- Restaurant data is kept while the account is active. Guest feedback is kept for the restaurant until they delete it or close their account; copies a restaurant downloads are its own responsibility. Anonymous visit counts are kept for reporting. A guest profile is kept until you delete it.
- Your choices
- You can ask us for a copy of your data, to correct it, or to delete it, by emailing support@mooko.app. Guests can also ask the restaurant directly.
- Questions about your data?
- Write to support@mooko.app or message us on WhatsApp.
- Email us
- Ask on WhatsApp
- Read our Terms of Service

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

**aria-labels**: `a: Mooko home`, `nav: Main`, `button: Open menu`, `section: Privacy Policy`, `nav: On this page`, `nav: Product`, `nav: Company`, `nav: Legal`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", "Mooko"

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Mooko home | link | header | always | navigates to `/` | 91×26 | 91×26 |
| Get started | link | header | always | navigates to `/register` | 134×40 | 134×40 |
| Open menu | button | header | always |  | 44×44 | hidden |
| On this page | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 350×56 | hidden |
| support@mooko.app | link | main | always | navigates to `mailto:support@mooko.app` | 161×20 | 161×20 |
| Email us | link | main | always | navigates to `mailto:support@mooko.app` | 302×48 | 120×48 |
| Ask on WhatsApp | link | main | always | navigates to `https://wa.me/<support WhatsApp number>?text=Hi%20Mooko%2C%20I%20have%20a%20question%20about%20my%20restaurant.` (new tab) | 302×48 | 196×48 |
| Read our Terms of Service | link | main | always | navigates to `/terms` | 214×44 | 226×44 |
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
| Guests visiting a restaurant page | link | main | 1440 only | navigates to `#guests` | hidden | 240×40 |
| Guests with a Mooko profile | link | main | 1440 only | navigates to `#customer-profiles` | hidden | 240×40 |
| Restaurant owners and teams | link | main | 1440 only | navigates to `#owners` | hidden | 240×40 |
| Who processes data for us | link | main | 1440 only | navigates to `#processors` | hidden | 240×40 |
| How long we keep data | link | main | 1440 only | navigates to `#retention` | hidden | 240×40 |
| Your choices | link | main | 1440 only | navigates to `#your-choices` | hidden | 240×40 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

not applicable (no form on this page)

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /privacy | Privacy Policy | [default-320.webp](../screenshots/public/privacy/default-320.webp), [default-390.webp](../screenshots/public/privacy/default-390.webp), [default-768.webp](../screenshots/public/privacy/default-768.webp), [default-1440.webp](../screenshots/public/privacy/default-1440.webp) |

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

Heading order (390): h1 "Privacy Policy" → h2 "In short" → h2 "Guests visiting a restaurant page" → h2 "Guests with a Mooko profile" → h2 "Restaurant owners and teams" → h2 "Who processes data for us" → h2 "How long we keep data" → h2 "Your choices" → h2 "Questions about your data?".

Landmarks: header, main, section "Privacy Policy", nav "On this page", section "In short", section "Guests visiting a restaurant page", section "Guests with a Mooko profile", section "Restaurant owners and teams", section "Who processes data for us", section "How long we keep data", section "Your choices", aside, footer, nav "Product", nav "Company", nav "Legal".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Mooko home | outline 1px #111111 @0.5 |
| 2 | a | Get started | outline 2px #111111 |
| 3 | button | Open menu | outline 2px #111111 |
| 4 | summary | On this page | outline 1px #111111 @0.5 |
| 5 | a | support@mooko.app | outline 1px #111111 @0.5 |
| 6 | a | Email us | shadow #111111 @0.5 0px 0px 0px 3px, |
| 7 | a | Ask on WhatsApp | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 8 | a | Read our Terms of Service | outline 1px #111111 @0.5 |
| 9 | a | How it works | outline 2px #111111 |
| 10 | a | Guest page | outline 2px #111111 |
| 11 | a | Owner dashboard | outline 2px #111111 |
| 12 | a | Pricing | outline 2px #111111 |
| 13 | a | Add to home screen (optional) | outline 2px #111111 |
| 14 | a | FAQ | outline 2px #111111 |
| 15 | a | Updates | outline 2px #111111 |
| 16 | a | Contact | outline 2px #111111 |
| 17 | a | Register your restaurant | outline 2px #111111 |
| 18 | a | Restaurant sign in | outline 2px #111111 |
| 19 | a | Privacy Policy | outline 2px #111111 |
| 20 | a | Terms of Service | outline 2px #111111 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 18px / 400 | Mooko gives restaurants a page with their menu, Wi | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | Last updated 17 December 2026 | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Write to support@mooko.app or message us on WhatsA | 14 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | © Mooko · Made for cafés and restaurants in Pakist | 1 |
| 9.82 | yes | #3F3F3F (hard-coded) | #F7F7F5 (--background) | 16px / 400 | You don't need an account. We set no advertising o | 24 |
| 9.82 | yes | #3F3F3F (hard-coded) | #F7F7F5 (--background) | 16px / 500 | support@mooko.app | 1 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 16px / 600 | Email us | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 13px / 600 | Legal | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 40px / 800 | Privacy Policy | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 24px / 800 | Guests visiting a restaurant page | 6 |

Controls under 44px in either dimension at 390: "Mooko home" 91×26, "Get started" 134×40, "support@mooko.app" 161×20, "FAQ" 29×44 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 208 ms on span "Feedback goes only to that restaurant. Comments are never pu"; 1440px 200 ms on li "You don't need an account. We set no advertising or tracking".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 159uqo7mb-fgu.js 43, 04aikeb2p1c_n.js 36, 0sr43olfo6l6t.js 35, 36iqzvxb4eamb.js 26, 02z0i5u8d6k87.js 25.

## 14. Tests

`tests/e2e/marketing.spec.ts`, `responsive.spec.ts`; linked from register (`self-signup.spec.ts`).

## 15. Known issues and open questions

- `support@mooko.app` link measures 161×20 at 390 (inline text link).
