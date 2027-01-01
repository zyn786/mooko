# Set up your café (owner onboarding)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/onboarding` | public | complete | 2027-01-01 | loyalty flags on (port 3100) | new account with no café, then the same account as owner |

Rebuilt 2027-01-01 from the owner's prototype. The screenshots and measurements of the old one-page form
(2026-12-18) no longer apply; `docs/site-spec/screenshots/public/onboarding/` still shows that form.

## Who can open it

Any signed-in account; signed out → 307 to `/login?next=…` (proxy). `noindex`, never cached.

- **No café, or only works somewhere as staff:** the setup starts from nothing. Every step after Welcome
  opens "Your place" until a café exists.
- **Owner or manager:** the setup edits the active café.
- **Café still `pending`** (made by Mooko, not approved): "<name> is waiting for approval" and a link to the dashboard.

## Steps

The step is in the address, so reload and the phone's back button work. Each step saves as the owner goes on.

| Step | Address | What it does | Saves with |
|---|---|---|---|
| 1 Welcome | `/onboarding` | "Set up my café"; with a café "Continue with <name>" (next open step) and "Add another café" | — |
| 2 Your place | `?step=place` | name, city (Islamabad, Lahore, Karachi, Other), logo, live preview. No Skip until the café exists | `savePlace` |
| 3 Menu | `?step=menu` | photo or PDF, typed dishes, or a sample; all three end in one list to check | `/api/menu-import`, `applyMenuImportAction` |
| 4 Wi-Fi, hours | `?step=wifi` | guest network, hour presets or own times, days off | `saveWifi`, `saveOpeningHours` |
| 5 Test scan | `?step=scan` | shows the code of Table 1 and waits for a real scan, then "You're live!" | `ensureTestCode`, `GET /api/qr/[id]/scans` |
| 6 Print | `?step=print` | one A6 card per table with its own code, as a PDF | `makeTableCodes` |

`&from=home` (links from the dashboard checklist) does one step and returns to `/dashboard`. `&new=1` on
"Your place" makes another café.

## Rules

- **Creating the café** uses `register_restaurant` as before: live at once, 30-day trial, at most 3 per account,
  10 tries per hour. The web address comes from the name; if taken, the city or a short random ending is added.
- **Logo:** uploaded after the café exists. If that fails the café stays saved and the form says so.
- **Menu:** "Snap your menu" is hidden when `DEEPSEEK_API_KEY` is not set. A dish without a price can't be saved.
  Dishes already on the menu are left out. "Too busy? We'll add it" opens Mooko's support WhatsApp.
- **Wi-Fi:** no password = open network; a saved password is never shown, and leaving it empty keeps it.
- **Hours that differ by day** are kept unless the owner picks new ones here.
- **Test scan** is counted like any scan. The page asks every 2.5 seconds while visible, for 10 minutes at most.
- **Print:** up to 50 tables, and never more codes than the plan allows. Existing "Table N" codes are reused. The PDF
  is made in the browser (`table-cards.ts`, `table-cards-pdf.ts`); codes are drawn as shapes, so they print sharp.

Type of business, phone, address and the web address are no longer asked here; they are under Settings.

## Tests

`tests/unit/setup.test.ts`, `tests/unit/table-cards-pdf.test.ts`, `tests/e2e/self-signup.spec.ts` (the whole setup),
`tests/e2e/journeys.spec.ts`. Not covered: reading a real photo, and the logo upload (neither service runs locally).
