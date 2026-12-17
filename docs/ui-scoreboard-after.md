# UI scoreboard: after (UX audit close-out, 2026-12-18)

The "before" figures are in `docs/ui-inventory.md` (Step 0, left unedited). Same method: local
production build with every V2 flag on, the local copy of Caffé Praha (106 menu items, no guest
events, so Analytics charts are empty), 390 × 844 phone viewport, signed in as the owner.
Controls = visible links, buttons, inputs, selects, switches, tabs and summaries. "Under 44 px" is
the box size; almost all of these carry a 44 px hit area (the `hit-target` utility), listed below.

## Page size at 390 px

| Page | Height (before → after) | Controls | Under 44 px | Under 32 px | Text under 12 px | Sideways scroll |
|---|---|---|---|---|---|---|
| Home `/dashboard` | 1,646 → 1,564 | 24 → 19 | 6 → 5 | 3 → 2 | 0 → 0 | no |
| Menu `/dashboard/menu` (one category on screen) | 13,560 → 1,412 | 414 → 57 | 278 → 41 | 207 → 16 | 51 → 0 | no |
| Analytics `/dashboard/analytics` | 5,554 → 5,355 | 31 → 19 | 20 → 6 | 3 → 3 | 32 → 0 | no |
| Feedback `/dashboard/feedback` | 1,102 → 918 | 16 → 15 | 1 → 5 | 1 → 1 | 0 → 0 | no |
| Loyalty `/dashboard/loyalty` (Card tab) | 2,109 → 1,400 | 25 → 17 | 6 → 7 | 6 → 3 | 0 → 0 | no |
| Loyalty → Messages (was Broadcasts page) | 1,995 → 1,943 | 20 → 14 | 10 → 9 | 10 → 5 | 0 → 0 | no |
| QR & NFC `/dashboard/qr` (now with tables) | 1,767 → 2,088 | 19 → 21 | 3 → 3 | 2 → 2 | 0 → 0 | no |
| Orders `/dashboard/orders` | 1,046 → 874 | 9 → 11 | 1 → 1 | 1 → 1 | 0 → 0 | no |
| Team & devices `/dashboard/staff` (Team + Devices) | 1,238 → 2,050 | 12 → 21 | 2 → 2 | 2 → 2 | 0 → 0 | no |
| Settings index | 1,322 → 901 | 17 → 12 | 1 → 1 | 1 → 1 | 0 → 0 | no |
| Restaurant profile → Details | 923 → 1,101 | 15 → 16 | 2 → 2 | 2 → 2 | 0 → 0 | no |
| Profile → Hours (was Notifications & region) | 2,526 → 2,495 | 17 → 41 | 9 → 9 | 9 → 9 | 0 → 0 | no |
| Profile → Locations (was Branches) | 844 → 1,420 | 10 → 19 | 3 → 4 | 3 → 4 | 0 → 0 | no |
| Account (was Your account, Security, Privacy & data) | 844 + 844 + 2,095 → 1,922 | 10 + 8 + 9 → 14 | 1 + 1 + 3 → 4 | 1 + 1 + 3 → 4 | 0 → 0 | no |
| Subscription & billing | 1,903 → 1,016 | 15 → 9 | 2 → 2 | 2 → 2 | 0 → 0 | no |
| Counter → Orders tab | 844 → 844 | 1 → 8 | 0 → 0 | – → 0 | – → 0 | no |
| Counter → Loyalty tab | 844 → 844 | 3 → 7 | 0 → 0 | – → 0 | – → 0 | no |
| Counter → Menu tab (one category on screen) | 8,107 → 947 | 107 → 32 | 106 → 27 | – → 8 | – → 0 | no |
| Guest `/b/cafe-praha` | 1,210 → 1,213 | 24 → 19 | 2 → 1 | 1 → 1 | 19 → 0 | no |
| Guest `/b/cafe-praha/menu` | 13,791 → 13,791 | 143 → 141 | 17 → 17 | 0 → 0 | 121 → 0 | no |

Settings → Devices (955 px before) is now the Devices section of Team & devices. Counter tab
counts now include the counter's header (staff name, sign out), which the before run left out.

## Small controls that remain

- Menu: 20 category tabs (36 px tall), the 8 sold-out switches (40 × 24), the 7 item rows
  (22 px text buttons) and a few header buttons: all have a 44 px hit area.
- Feedback: the 4 status tabs (36 px tall, 44 px hit area). They were full-size links before;
  as real tabs they are smaller boxes, so the count rose.
- Analytics: the two date fields are 22 px tall inside a 56 px label that opens them, so the
  whole label is the target.
- Profile → Hours: the opening-hours time fields (two per day) are most of the 41 controls.

## Close-out fixes (this pass)

- Text under 12 px: Analytics chart axis labels and the Menu count badges were 11 px; now 12 px
  and 13 px (`text-xs`). Zero sub-12 px text on every measured page.
- `/forgot-password` removed: 308 → `/login` (the "Remove (evidence)" row). The robots.txt
  disallow for it went with it.
- `/unavailable` and `/t-not-found`: the "Go to" button now reads "Go to mooko.app" as text
  (it was the logo image).
- `/me/card/[slug]` with no stamp card: adds "See your other cards" (→ `/me`).
- Home intro: the 00→100 counter was removed (owner, 2026-12-18).

## Not changed

- `/b/mooko` H1: it holds the Mooko logo, whose alt text gives the heading its name ("Mooko"),
  so screen readers announce a heading. Left as is.
- Guest menu height (13,791 px): the full menu on one scrolling page is the guest page's design;
  the category chips jump within it.
