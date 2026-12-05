# Manual test plan (pre-launch)

Run these on the **production** deployment (Vercel + Mumbai DB) after `pnpm smoke <url>` passes. Automated tests
cover most of this on staging; this plan covers real devices, real e-mail, real printing and things headless
browsers can't do.

Mark each line ✅ / ❌ and add a note. Any ❌ in sections 1–4 blocks launch.

## Devices

| Device | Browser | Who |
| --- | --- | --- |
| Mid-range Android (e.g. Redmi, Galaxy A) | Chrome | |
| iPhone (iOS 17+) | Safari | |
| Laptop | Chrome, **Firefox**, Safari/Edge | |
| Tablet (optional) | Safari or Chrome | |

## 1. Guest: scan to feedback (phones)

1. Print a QR from the dashboard and scan it with the phone camera. The restaurant page opens in under ~3 s on 4G.
2. Tap an NFC tag. The same page opens.
3. Wi-Fi: "Show password" reveals it, and Copy works.
4. Open the menu:
   - category chips scroll and jump
   - search filters as you type
   - a sold-out item shows "Sold out"
5. Open a sized item. All sizes and prices are listed, and "from PKR …" shows in the list.
6. Leave feedback (rating + comment). A thank-you appears, and the owner sees it in Feedback within a minute.
7. Turn on flight mode and reopen the page seen before. It still opens (offline copy), and the Wi-Fi password is
   **not** shown offline.
8. Phone text size at its largest: no sideways scrolling, and nothing is cut off.

## 2. Owner sign-up and setup

1. Register with a real e-mail. The code arrives (check spam), and verifying lands on onboarding.
2. Create the restaurant. The dashboard shows the black header strip with **Live** and a 30-day trial.
3. Profile: upload a logo and cover from the phone camera roll (large HEIC/JPG). It shrinks and uploads.
4. Menu:
   - add a category with Quick pick
   - add an item with a photo and one price
   - add an item with Sizes (Half/Full) plus serving size and prep time
   - check both on the guest menu
5. Menu on a phone:
   - the floating "Add item" button is above the tab bar and doesn't cover row buttons at the end of the list
   - the category chips stay pinned while scrolling
6. Toggle an item's availability. The guest page updates after a refresh.
7. `⋯` menu: Move up/down, Duplicate (the copy is hidden), Delete (asks first).
8. QR & NFC: download the PNG and the print sheet, then print one page on a real printer. The QR scans from
   paper at arm's length.

## 3. Team and roles

1. Invite a manager and a staff member (real e-mails). The invites arrive, and accepting lands in the dashboard.
2. Staff sees only the menu availability board and the feedback (read-only). They have no Settings or Analytics.
3. Remove the staff member. Their next page load is signed out of that restaurant.

## 4. Billing (manual payments)

1. Settings → Subscription: upload a payment proof (PDF and photo). Super Admin sees it.
2. Super Admin approves it. The owner's plan and renewal date update, and an e-mail arrives.
3. Super Admin sets a restaurant past due, then past the grace period. The guest page shows `/unavailable`;
   setting it back to active restores it.

## 5. Browsers

1. **Firefox (desktop): open the guest page → "Leave feedback" sheet → select a star → submit.** Headless Firefox
   crashes here in automated tests (the test is marked `fixme` there). Confirm that real Firefox works.
2. Safari iOS: add the page to the Home Screen. It opens standalone, and the "new version" banner does **not**
   show on first visit.
3. Edge or Chrome at 200 % zoom on the dashboard (Home, Menu, Feedback, Analytics): no sideways scrolling.

## 6. Accessibility spot checks

1. Keyboard only on desktop: Tab through Home and the Menu editor. Focus is always visible. Open and close the
   item dialog with Enter and Esc, and focus returns to the button.
2. Screen reader (VoiceOver iOS or TalkBack): the guest menu reads item name, price and sold-out state. Switches
   in the item editor announce their names.
3. Reduce motion turned on: no entrance animations.

## 7. Super Admin

1. Sign in, and MFA is required.
2. Restaurants list, plan change, custom limits. The owner's limits change.
3. The Mooko brand page edits show at `/b/mooko`.

## Sign-off

| Section | Result | Tester | Date |
| --- | --- | --- | --- |
| 1 Guest | | | |
| 2 Owner | | | |
| 3 Team | | | |
| 4 Billing | | | |
| 5 Browsers | | | |
| 6 Accessibility | | | |
| 7 Super Admin | | | |
