# Mooko — UI/UX Design Specification (V1)

> Provided by the owner on 2026-12-01. Source of truth for UI/UX. Where it conflicts
> with earlier docs, this wins for UI, except where a product decision is recorded in
> `IMPLEMENTATION_PLAN.md` → Decision log. Gap analysis: `docs/UI_UX_GAP_ANALYSIS.md`.

**Product:** Mooko · **Domain:** mooko.app · **Tagline:** One tap. Everything connected. ·
**Market:** Pakistan · **Platform:** Responsive web app + installable PWA

## 1. Role
Senior SaaS product designer / UI-UX architect / design-systems specialist. Design the
complete platform: marketing site, restaurant experience, digital menu, owner and manager
dashboards, staff management, QR/NFC, feedback, Super Admin, auth + onboarding, mobile PWA.
**No loyalty** anywhere (points, stamps, rewards, wallets, memberships, terminals).

## 2. Product vision
One universal QR/NFC entry → restaurant profile. Customers: explore, browse menu, see PKR
prices, Wi-Fi, contact, socials, location + hours, Google Reviews, private feedback.
Principles: one entry point, no app download, no customer registration to browse,
mobile-first, installable PWA, simple dashboard, fast pages, premium design, nothing extra.

## 3. Brand

> **Implementation note (accessibility):** secondary text `#777C73` measures 4.27:1 on
> white and 3.79:1 on `#F0F2EC` — below WCAG AA (4.5:1). The app uses **`#6B7066`**
> (5.08 / 4.81 / 4.50) for secondary text; all other colours are used as specified.

Primary black `#111111` · Electric lime `#C7F36B` · White `#FFFFFF` · Background `#F8F9F6` ·
Surface `#FFFFFF` · Secondary background `#F0F2EC` · Border `#E7E9E2` · Primary text
`#171914` · Secondary text `#777C73`. Lime used strategically (key buttons, active states,
brand details) — never the whole UI. Headings Plus Jakarta Sans, body Inter.
Inspiration (original identity, not copied): Candour, Linear, Stripe, Apple, premium
hospitality sites.

## 4. Responsive
iPhone Safari + PWA, Android Chrome + PWA, Samsung Internet, iPad, Android tablets,
desktop Chrome/Edge/Safari/Firefox. Test 320, 375, 390, 430, 768, 1024, 1440. Mobile-first
for public pages; no horizontal overflow; iPhone safe areas; drawers, bottom sheets,
touch-friendly controls.

## 5. PWA
Installable (iPhone + Android), standalone, app icon, splash/loading where supported,
install instructions, offline fallback, update notification. Install optional; profiles and
menus work without installing. No native-only features.

## 6. Public website
1. `/` — sections: navigation, hero, product demo, how it works, digital menu showcase,
   QR/NFC showcase, restaurant profile showcase, feedback feature, benefits, FAQ, CTA,
   footer. Hero: **"Your Restaurant. One Simple Tap."** Supporting: "Bring your restaurant
   menu, Wi-Fi, contact information and customer experience together with one simple QR
   code." CTAs: **Get Started** / **See How It Works**. Realistic phone mockup of a profile.
2. `/how-it-works` — 6 steps: create profile → add menu → Mooko generates universal QR →
   place QR/NFC stands → customer scans/taps → customer explores.
3. `/features` — Digital Menu, Restaurant Profile, QR & NFC, Wi-Fi, Social links, Contact,
   Google Reviews, Private Feedback, Dashboard, Multi-branch.
4. `/pricing` — configurable pricing content; no invented fixed prices.
5. `/about` — mission and product.
6. `/contact` — contact form, email, phone, business inquiry details.
7. Auth — `/login`, `/register`, `/forgot-password`.

## 7. Customer experience (most important)
No login to browse.
- **8. `/b/[slug]`** — Header: logo, name, location, optional open status. Hero: cover,
  description, **View Menu**. Quick actions (4): **Menu, Wi-Fi, Location, Feedback**.
  Sections: about, featured menu items, social links, Google Reviews, contact, opening
  hours, address + map link. Footer: Powered by Mooko. Interactions: View Menu → menu;
  Wi-Fi → bottom sheet; Location → configured map; Feedback → private form; Google Reviews
  → configured link; socials → destinations. Restaurant branding dominates; Mooko subtle.
- **9. `/b/[slug]/menu`** — Header: back, logo/name, **search icon**. Content: title,
  category nav, **featured items if configured**, listings. Cards: image, name,
  description, PKR price, availability. Interactions: **search**, switch categories,
  **view item details**, view unavailable items. No cart/ordering/checkout/payments.
  States: loading skeleton, empty menu, **empty category**, unavailable item, **search
  results, no search results**.
- **10. Menu item details** — large image, name, description, price, availability. No
  ordering.
- **11. Wi-Fi bottom sheet** — network name, **security type**, password, **Copy
  Password** (primary), **Done** (secondary), copied confirmation, **connection
  instructions**; never promise automatic connection.
- **12. Location** — address, city, map preview where supported, **Open in Google Maps**,
  contact info; uses configured map link.
- **13. `/feedback/[restaurantSlug]`** — headline **"How was your visit?"**; ratings:
  overall, food, service, atmosphere; optional comment; optional contact; primary
  **Send Feedback**; message **"Your feedback is private and goes directly to the
  restaurant."**; success screen after submission. Google Reviews stays separate — never
  require feedback before Google.

## 8. Restaurant dashboard
Desktop: sidebar (logo, restaurant selector, nav, user profile); **top bar (page title,
branch selector, notifications, profile menu)**; main area.
Sidebar: OVERVIEW Dashboard · BUSINESS Restaurant Profile, Branches, Digital Menu ·
CUSTOMER EXPERIENCE Feedback, QR & NFC · OPERATIONS Staff · INSIGHTS Analytics ·
SETTINGS Settings. No loyalty nav.
Mobile: compact header, drawer, responsive cards, mobile forms, tables → cards, no
horizontal scroll.
- **14. `/dashboard`** — metric cards: Profile Views, Menu Views, Feedback Received,
  **Menu Items count, Active Branches** (only tracked metrics). Charts: profile visits,
  menu views, **feedback trends**. **Recent activity**: new feedback, menu changes,
  profile updates, new branches. **Quick actions**: Edit Profile, Add Menu Item, Create
  Category, Download QR, View Public Profile. No fake data.
- **15. `/dashboard/profile`** — sections: Basic info, Branding, Contact, Location,
  Opening hours, Social, Google Reviews, **Public profile preview**. Fields incl.
  **Country**. Save Changes + **Preview Profile**.
- **16. `/dashboard/branches`** — name, address, city, phone, status, **staff count**;
  add / edit / activate / deactivate.
- **17. `/dashboard/menu`** — overview: menu status, # categories, # items, public preview;
  Add Category, Add Item, Reorder Categories, Preview Menu.
- **18. `/dashboard/menu/categories`** — name, **image**, item count, visibility, order;
  create, edit, reorder, hide, delete.
- **19. `/dashboard/menu/items`** — **searchable** table: image, name, category, price,
  availability, actions; add, edit, **duplicate**, delete, toggle availability. Editor:
  name, description, category, price, image, availability, display order.
- **20. `/dashboard/feedback`** — overall/food/service/atmosphere, customer details, message,
  date, status; **search**, filter, sort, pagination; mark reviewed.
- **21. `/dashboard/qr`** — logo, name, public URL, QR preview, NFC destination; Download
  PNG / SVG, **Print QR**, Copy URL; copy "Your QR code always opens your restaurant's
  Mooko profile."; stable destinations; **print-friendly table-stand layout**.
- **22. `/dashboard/analytics`** — profile views, menu views, feedback, **popular menu
  categories where reliably tracked**, ratings; 7/30/90/custom. No sales/revenue claims.
- **23. `/dashboard/staff`** — name, email, role, **branch**, status; Invite, Edit Role,
  **Assign Branch**, Deactivate. Roles **OWNER, MANAGER, STAFF**; staff only permitted
  features. No loyalty terminal.
- **24. `/dashboard/settings`** — General, Account, Security, Notifications, Currency,
  Time zone, **Privacy**. Defaults PK / PKR / Asia/Karachi / English.

## 9. Super Admin (`/super-admin`, admins only)
Layout: **dedicated sidebar**, top nav, **search**, notifications, admin profile.
Sidebar: Overview, Restaurants, Users, **Customers**, Categories, Plans, **Subscriptions**,
**Activity**, Audit Logs, **Settings**.
- **25. Overview** — Total/Active/Pending/Suspended restaurants, **Total Customers, Total
  Branches**; charts: restaurant registrations, customer registrations, platform activity;
  recent activity.
- **26. Restaurants** — restaurant, owner, category, registration date, status, actions;
  filters; view/approve/suspend/reactivate.
- **27. Create restaurant** — name, owner, email, **phone**, category, **country, city,
  initial branch, account status**.
- **28. Restaurant details** — **tabs**: Overview, Owner, Branches, Staff, Customers,
  Activity, Settings.
- **29. Users** — name, email, role, status, created; invite, change role, deactivate.
- **30. Customers** — customer, email, interactions where permitted, registered, status;
  privacy-conscious.
- **31. Categories** — with default templates.
- **32. Plans** — name, price metadata, feature limits, **duration**, status. No payments.
- **33. Subscriptions** — manual subscription metadata + access status.
- **34. Activity** — platform-wide events with filters.
- **35. Audit logs** — actor, action, target, restaurant, timestamp, **request reference**.
- **36. Settings** — platform settings, security, admin preferences, notifications.

## 10. Authentication and onboarding
Login, **registration**, forgot password, email verification, **restaurant onboarding**,
owner account setup. Onboarding: 1 create account → 2 restaurant info → 3 logo + cover →
4 contact + location → 5 first branch → 6 menu (or skip) → 7 generate QR → 8 dashboard.

## 11. Shared components
Navigation (public navbar, restaurant header, dashboard sidebar + top bar, mobile drawer,
admin nav); forms (text, email, phone, number, textarea, select, date picker, checkbox,
switch, file upload, search); interface (buttons, icon button, metric/restaurant/menu
item/feedback cards, data table, status badge, modal, bottom sheet, confirm dialog, toast,
tabs, pagination, skeleton, empty, error). One visual language.

## 12. States
Default, hover, focus, active, disabled, loading, success, error, empty, permission
denied. Search filters menu; categories change content; QR downloads are real; profile
save validates + persists; feedback success only after server success; dashboard filters
change real data. No buttons without behaviour.

## 13. Delivery order
1 Design system → 2 Customer mobile → 3 Restaurant dashboard → 4 Super Admin →
5 Auth → 6 Marketing site → 7 Responsive review.

## 14. Final rules
No loyalty, stamps, points, rewards, wallets, staff terminals, customer loyalty
registration, ordering, checkout, reservations, booking, POS, or unnecessary features.
Simplest useful version. **One tap. Everything connected.**
