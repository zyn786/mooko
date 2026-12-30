# Components

Every file under `src/components` (ui, dashboard, marketing, pwa, and the shared files at the top
level) and every feature component that more than one route uses. Feature components used by a
single route are described in that route's page file. Local build, branch `v2-milestones`,
2026-12-18.

## How this was built

- **Used by:** an import graph of `src` (every `import`/`export … from` and `import()`, with the
  `@/` alias). A route uses a file when the file is reachable from the route's `page.tsx` or
  `route.ts`. A file reachable from a `layout`, `loading`, `error` or `not-found` file is listed
  "through layouts", since it is on every page below that layout. No file came out unused.
- **What it is:** the component's own doc comment where one sits directly above the export (marked
  *code comment*); otherwise written from reading the file (marked *written from the code*).
- **Props:** the exported function's parameter list as written in the source (long ones cut with
  "…").
- **Variants:** the `cva` variants in the file.
- **States:** state-like props found in the signature, and Radix `data-state` where the file uses
  Radix. Each page file documents the states it actually shows.
- **Measured:** computed box sizes of the elements with the component's `data-slot`, across the 24
  pages of the Step 2 sweep (`01-design-system.md`), at 390 and 1440 px. Components without a
  `data-slot` are measured where they appear, in the page files.
- Counts: 116 files: UI primitives 20, Dashboard 23, Marketing 19, PWA 5, Other shared components 16, Feature components used on more than one route 33.

## Index

| Component file | Kind | Used by |
|---|---|---|
| [`components/ui/alert-dialog.tsx`](#components-ui-alert-dialog-tsx) | client component | 9 routes |
| [`components/ui/badge.tsx`](#components-ui-badge-tsx) | server component | 8 routes |
| [`components/ui/button.tsx`](#components-ui-button-tsx) | server component | layout + 50 routes |
| [`components/ui/card.tsx`](#components-ui-card-tsx) | server component | 16 routes |
| [`components/ui/checkbox.tsx`](#components-ui-checkbox-tsx) | client component | 6 routes |
| [`components/ui/dialog.tsx`](#components-ui-dialog-tsx) | client component | 6 routes |
| [`components/ui/dropdown-menu.tsx`](#components-ui-dropdown-menu-tsx) | client component | layout + 5 routes |
| [`components/ui/form-error.tsx`](#components-ui-form-error-tsx) | server component | layout + 14 routes |
| [`components/ui/input.tsx`](#components-ui-input-tsx) | server component | layout + 32 routes |
| [`components/ui/label.tsx`](#components-ui-label-tsx) | client component | layout + 30 routes |
| [`components/ui/segmented.tsx`](#components-ui-segmented-tsx) | server component | 7 routes |
| [`components/ui/select.tsx`](#components-ui-select-tsx) | client component | 13 routes |
| [`components/ui/sheet.tsx`](#components-ui-sheet-tsx) | client component | layout + 10 routes |
| [`components/ui/skeleton.tsx`](#components-ui-skeleton-tsx) | server component | layout + 43 routes |
| [`components/ui/sonner.tsx`](#components-ui-sonner-tsx) | client component | layout |
| [`components/ui/stable-text.tsx`](#components-ui-stable-text-tsx) | server component | 9 routes |
| [`components/ui/switch.tsx`](#components-ui-switch-tsx) | client component | 14 routes |
| [`components/ui/tabs.tsx`](#components-ui-tabs-tsx) | client component | 5 routes |
| [`components/ui/textarea.tsx`](#components-ui-textarea-tsx) | server component | 15 routes |
| [`components/ui/tooltip.tsx`](#components-ui-tooltip-tsx) | client component | layout + 4 routes |
| [`components/dashboard/auto-refresh.tsx`](#components-dashboard-auto-refresh-tsx) | client component | 1 route |
| [`components/dashboard/copy-icon-button.tsx`](#components-dashboard-copy-icon-button-tsx) | client component | 2 routes |
| [`components/dashboard/copy-link-button.tsx`](#components-dashboard-copy-link-button-tsx) | client component | 4 routes |
| [`components/dashboard/dashboard-chrome.tsx`](#components-dashboard-dashboard-chrome-tsx) | server component | layout |
| [`components/dashboard/feedback-bars.tsx`](#components-dashboard-feedback-bars-tsx) | client component | 1 route |
| [`components/dashboard/hero-week.tsx`](#components-dashboard-hero-week-tsx) | client component | 1 route |
| [`components/dashboard/home-hero.tsx`](#components-dashboard-home-hero-tsx) | server component | 1 route |
| [`components/dashboard/live-preview.tsx`](#components-dashboard-live-preview-tsx) | server component | 4 routes |
| [`components/dashboard/mobile-nav.tsx`](#components-dashboard-mobile-nav-tsx) | client component | layout |
| [`components/dashboard/nav-badges.ts`](#components-dashboard-nav-badges-ts) | module (.ts) | layout |
| [`components/dashboard/nav-config.ts`](#components-dashboard-nav-config-ts) | module (.ts) | layout |
| [`components/dashboard/nav-links.tsx`](#components-dashboard-nav-links-tsx) | client component | layout |
| [`components/dashboard/page-skeletons.tsx`](#components-dashboard-page-skeletons-tsx) | server component | layout + 32 routes |
| [`components/dashboard/page-states.tsx`](#components-dashboard-page-states-tsx) | server component | layout + 32 routes |
| [`components/dashboard/preview-frame.tsx`](#components-dashboard-preview-frame-tsx) | client component | 4 routes |
| [`components/dashboard/print-button.tsx`](#components-dashboard-print-button-tsx) | client component | 1 route |
| [`components/dashboard/restaurant-switcher.tsx`](#components-dashboard-restaurant-switcher-tsx) | client component | layout |
| [`components/dashboard/settings-back.tsx`](#components-dashboard-settings-back-tsx) | server component | 4 routes |
| [`components/dashboard/share-icon-button.tsx`](#components-dashboard-share-icon-button-tsx) | client component | 1 route |
| [`components/dashboard/tab-bar.tsx`](#components-dashboard-tab-bar-tsx) | client component | layout |
| [`components/dashboard/top-bar-menus.tsx`](#components-dashboard-top-bar-menus-tsx) | client component | layout |
| [`components/dashboard/top-bar-status.ts`](#components-dashboard-top-bar-status-ts) | module (.ts) | layout |
| [`components/dashboard/top-bar.tsx`](#components-dashboard-top-bar-tsx) | server component | layout |
| [`components/marketing/blocks.tsx`](#components-marketing-blocks-tsx) | server component | 5 routes |
| [`components/marketing/contact-sheet.tsx`](#components-marketing-contact-sheet-tsx) | client component | 5 routes |
| [`components/marketing/feature-pile.tsx`](#components-marketing-feature-pile-tsx) | client component | 1 route |
| [`components/marketing/hero-phone.tsx`](#components-marketing-hero-phone-tsx) | server component | 1 route |
| [`components/marketing/home-client.tsx`](#components-marketing-home-client-tsx) | client component | 1 route |
| [`components/marketing/home.tsx`](#components-marketing-home-tsx) | server component | 1 route |
| [`components/marketing/legal-page.tsx`](#components-marketing-legal-page-tsx) | server component | 2 routes |
| [`components/marketing/mobile-site-menu.tsx`](#components-marketing-mobile-site-menu-tsx) | client component | 5 routes |
| [`components/marketing/offscreen-pause.tsx`](#components-marketing-offscreen-pause-tsx) | client component | 1 route |
| [`components/marketing/product-ui.tsx`](#components-marketing-product-ui-tsx) | server component | 1 route |
| [`components/marketing/reveal-once.tsx`](#components-marketing-reveal-once-tsx) | client component | 5 routes |
| [`components/marketing/sample.ts`](#components-marketing-sample-ts) | module (.ts) | 1 route |
| [`components/marketing/section-nav.tsx`](#components-marketing-section-nav-tsx) | client component | 5 routes |
| [`components/marketing/sections.tsx`](#components-marketing-sections-tsx) | server component | 2 routes |
| [`components/marketing/site-header.tsx`](#components-marketing-site-header-tsx) | server component | 5 routes |
| [`components/marketing/site-intro.tsx`](#components-marketing-site-intro-tsx) | server component | 1 route |
| [`components/marketing/sticky-cta.tsx`](#components-marketing-sticky-cta-tsx) | client component | 1 route |
| [`components/marketing/updates-sheet.tsx`](#components-marketing-updates-sheet-tsx) | client component | 5 routes |
| [`components/marketing/whatsapp-icon.tsx`](#components-marketing-whatsapp-icon-tsx) | server component | 5 routes |
| [`components/pwa/install-card.tsx`](#components-pwa-install-card-tsx) | client component | 2 routes |
| [`components/pwa/install-store.ts`](#components-pwa-install-store-ts) | module (.ts) | 3 routes |
| [`components/pwa/service-worker.tsx`](#components-pwa-service-worker-tsx) | client component | layout |
| [`components/pwa/sign-out-button.tsx`](#components-pwa-sign-out-button-tsx) | client component | layout |
| [`components/pwa/standalone-redirect.tsx`](#components-pwa-standalone-redirect-tsx) | client component | 1 route |
| [`components/auth-shell.tsx`](#components-auth-shell-tsx) | server component | 3 routes |
| [`components/auth/auth-shell.tsx`](#components-auth-auth-shell-tsx) | server component | 1 route |
| [`components/brand/logo.tsx`](#components-brand-logo-tsx) | server component | layout + 20 routes |
| [`components/copy-button.tsx`](#components-copy-button-tsx) | client component | 3 routes |
| [`components/form-field.tsx`](#components-form-field-tsx) | server component | 22 routes |
| [`components/honeypot.tsx`](#components-honeypot-tsx) | server component | 9 routes |
| [`components/image-upload.tsx`](#components-image-upload-tsx) | client component | 3 routes |
| [`components/menu-hero.tsx`](#components-menu-hero-tsx) | client component | 1 route |
| [`components/nav-marker.tsx`](#components-nav-marker-tsx) | client component | layout |
| [`components/page-transition-key.ts`](#components-page-transition-key-ts) | module (.ts) | layout |
| [`components/page-transition-root.tsx`](#components-page-transition-root-tsx) | server component | layout |
| [`components/page-transition.tsx`](#components-page-transition-tsx) | client component | layout |
| [`components/route-error.tsx`](#components-route-error-tsx) | client component | layout |
| [`components/scan-intro.tsx`](#components-scan-intro-tsx) | client component | 1 route |
| [`components/turnstile.tsx`](#components-turnstile-tsx) | client component | 8 routes |
| [`components/zod-jitless.tsx`](#components-zod-jitless-tsx) | client component | layout |
| [`features/analytics/components/line-chart.tsx`](#features-analytics-components-line-chart-tsx) | client component | 3 routes |
| [`features/analytics/components/metric-glossary.tsx`](#features-analytics-components-metric-glossary-tsx) | server component | 2 routes |
| [`features/analytics/components/rating-bars.tsx`](#features-analytics-components-rating-bars-tsx) | server component | 2 routes |
| [`features/analytics/components/stat-tile.tsx`](#features-analytics-components-stat-tile-tsx) | server component | 4 routes |
| [`features/broadcasts/components/broadcast-composer.tsx`](#features-broadcasts-components-broadcast-composer-tsx) | client component | 2 routes |
| [`features/broadcasts/components/broadcast-history.tsx`](#features-broadcasts-components-broadcast-history-tsx) | server component | 2 routes |
| [`features/broadcasts/components/broadcasts-panel.tsx`](#features-broadcasts-components-broadcasts-panel-tsx) | server component | 2 routes |
| [`features/broadcasts/components/cancel-broadcast-button.tsx`](#features-broadcasts-components-cancel-broadcast-button-tsx) | client component | 2 routes |
| [`features/broadcasts/components/email-offers.tsx`](#features-broadcasts-components-email-offers-tsx) | client component | 2 routes |
| [`features/engagement/components/tracker.tsx`](#features-engagement-components-tracker-tsx) | client component | 4 routes |
| [`features/feedback/components/feedback-form.tsx`](#features-feedback-components-feedback-form-tsx) | client component | 2 routes |
| [`features/loyalty/components/card-scanner.tsx`](#features-loyalty-components-card-scanner-tsx) | client component | 2 routes |
| [`features/loyalty/components/counter-loyalty.tsx`](#features-loyalty-components-counter-loyalty-tsx) | client component | 2 routes |
| [`features/loyalty/components/stamp-dots.tsx`](#features-loyalty-components-stamp-dots-tsx) | server component | 4 routes |
| [`features/menu/components/availability-board.tsx`](#features-menu-components-availability-board-tsx) | client component | 2 routes |
| [`features/menu/components/category-bar-sync.ts`](#features-menu-components-category-bar-sync-ts) | module (.ts) | 3 routes |
| [`features/menu/components/category-chip-bar.tsx`](#features-menu-components-category-chip-bar-tsx) | client component | 3 routes |
| [`features/menu/components/public/item-sheet.tsx`](#features-menu-components-public-item-sheet-tsx) | client component | 3 routes |
| [`features/menu/components/public/menu-browser.tsx`](#features-menu-components-public-menu-browser-tsx) | client component | 3 routes |
| [`features/menu/components/tag-pills.tsx`](#features-menu-components-tag-pills-tsx) | server component | 4 routes |
| [`features/notifications/components/push-opt-in.tsx`](#features-notifications-components-push-opt-in-tsx) | client component | 2 routes |
| [`features/orders/components/browser-store.ts`](#features-orders-components-browser-store-ts) | module (.ts) | 3 routes |
| [`features/orders/components/order-board.tsx`](#features-orders-components-order-board-tsx) | client component | 2 routes |
| [`features/public-page/components/open-status.tsx`](#features-public-page-components-open-status-tsx) | client component | 2 routes |
| [`features/public-page/components/social-icon.tsx`](#features-public-page-components-social-icon-tsx) | server component | 7 routes |
| [`features/subscriptions/components/plan-limit-notice.tsx`](#features-subscriptions-components-plan-limit-notice-tsx) | server component | 4 routes |
| [`features/super-admin/components/admin-nav.tsx`](#features-super-admin-components-admin-nav-tsx) | client component | layout |
| [`features/super-admin/components/audit-table.tsx`](#features-super-admin-components-audit-table-tsx) | server component | 3 routes |
| [`features/super-admin/components/catalog-editors.tsx`](#features-super-admin-components-catalog-editors-tsx) | client component | 2 routes |
| [`features/super-admin/components/mfa-gate.tsx`](#features-super-admin-components-mfa-gate-tsx) | client component | layout |
| [`features/super-admin/components/section-header.tsx`](#features-super-admin-components-section-header-tsx) | server component | 11 routes |
| [`features/super-admin/components/section-tabs.tsx`](#features-super-admin-components-section-tabs-tsx) | client component | 11 routes |
| [`features/super-admin/components/status-actions.tsx`](#features-super-admin-components-status-actions-tsx) | client component | 2 routes |


## UI primitives (`src/components/ui`)

20 files.

### components/ui/alert-dialog.tsx

| | |
|---|---|
| What it is | shadcn AlertDialog (Radix): a modal that asks to confirm or cancel an action; overlay and content at z-index 50. *(written from the code)* |
| Kind | client component, 159 lines |
| Exports | `AlertDialog`, `AlertDialogAction`, `AlertDialogCancel`, `AlertDialogContent`, `AlertDialogDescription`, `AlertDialogFooter`, `AlertDialogHeader`, `AlertDialogMedia`, `AlertDialogOverlay`, `AlertDialogPortal`, `AlertDialogTitle`, `AlertDialogTrigger` |
| Props | `AlertDialog({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Root>)`<br>`AlertDialogAction({ className, variant = "default", size = "default", ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Action> & Pick<React.ComponentProps<typeof Button>, "variant" \| "size">)`<br>`AlertDialogCancel({ className, variant = "outline", size = "default", ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Cancel> & Pick<React.ComponentProps<typeof Button>, "variant" \| "size">)`<br>`AlertDialogContent({ className, size = "default", ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Content> & { size?: "default" \| "sm" })`<br>`AlertDialogDescription({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Description>)`<br>`AlertDialogFooter({ className, ...props }: React.ComponentProps<"div">)`<br>`AlertDialogHeader({ className, ...props }: React.ComponentProps<"div">)`<br>`AlertDialogMedia({ className, ...props }: React.ComponentProps<"div">)`<br>`AlertDialogOverlay({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Overlay>)`<br>`AlertDialogPortal({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Portal>)`<br>`AlertDialogTitle({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Title>)`<br>`AlertDialogTrigger({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>)` |
| Variants and sizes | – |
| States | Radix `data-state` (open/closed, checked/unchecked) |
| Measured | `alert-dialog-trigger`: 390 px 94–300 × 40–48 px, font 16px/600, 15px/600, radius 12px (13 seen); 1440 px 94–165 × 40–48 px, font 16px/600, radius 12px (13 seen) |
| Used by | `/dashboard/broadcasts`, `/dashboard/loyalty`, `/dashboard/menu`, `/dashboard/orders`, `/dashboard/profile`, `/dashboard/qr`, `/dashboard/staff`, `/me`, `/staff` |

### components/ui/badge.tsx

| | |
|---|---|
| What it is | shadcn Badge: a small pill label (`variant` default, secondary, destructive, outline, ghost, link). *(written from the code)* |
| Kind | server component, 38 lines |
| Exports | `Badge`, `badgeVariants` |
| Props | `Badge({ className, variant = "default", asChild = false, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants> & { asChild?: boolean })` |
| Variants and sizes | variant: default, secondary, destructive, outline, ghost, link |
| States | none in props |
| Measured | `badge`: 390 px 57–160 × 24–24 px, font 13px/500, radius full (6 seen); 1440 px 54–149 × 22–22 px, font 12px/500, radius full (6 seen) |
| Used by | `/dashboard`, `/dashboard/broadcasts`, `/dashboard/feedback`, `/dashboard/loyalty`, `/dashboard/profile`, `/dashboard/staff`, `/super-admin/payments`, `/super-admin/subscriptions` |

### components/ui/button.tsx

| | |
|---|---|
| What it is | shadcn Button (`cva`), with `asChild` (Radix Slot) to render a link as a button. Height, icon width and font size come from `globals.css` (`@layer components`, keyed on `data-slot` and `data-size`): 36 px desktop / 44 px below 1024 px for the default size; see 01-design-system.md, Control sizes. *(written from the code)* |
| Kind | server component, 67 lines |
| Exports | `Button`, `buttonVariants` |
| Props | `Button({ className, variant = "default", size = "default", asChild = false, ...props }: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean })` |
| Variants and sizes | variant: default, destructive, outline, secondary, ghost, link; size: default, xs, sm, lg, icon, icon-xs, icon-sm, icon-lg |
| States | none in props |
| Measured | `button`: 390 px 40–350 × 40–52 px, font 16px/600, 15px/600, radius full, 12px (33 seen); 1440 px 32–526 × 32–52 px, font 16px/600, 14px/600, radius full, 12px (47 seen) |
| Used by | through layouts: `(root) error`, `(root) not-found`, `/b/[slug] not-found`, `/dashboard error`, `/dashboard layout`, `/super-admin error`, `/super-admin layout`; 50 routes, including `/`, `/auth/verify`, `/b/[slug]`, `/dashboard`, `/dashboard/analytics`, `/dashboard/broadcasts`, `/dashboard/feedback`, `/dashboard/loyalty`, `/dashboard/loyalty/scan`, `/dashboard/menu`, `/dashboard/orders`, `/dashboard/profile` |

### components/ui/card.tsx

| | |
|---|---|
| What it is | shadcn Card family: `Card` (16 px radius, white, border), `CardHeader`, `CardTitle` (renders a real heading, h2 under the page h1), `CardDescription`, `CardAction`, `CardContent`, `CardFooter`. *(written from the code)* |
| Kind | server component, 59 lines |
| Exports | `Card`, `CardHeader`, `CardFooter`, `CardTitle`, `CardAction`, `CardDescription`, `CardContent` |
| Props | `Card({ className, ...props }: React.ComponentProps<"div">)`<br>`CardHeader({ className, ...props }: React.ComponentProps<"div">)`<br>`CardFooter({ className, ...props }: React.ComponentProps<"div">)`<br>`CardTitle({ className, as: Tag = "h2", ...props }: React.ComponentProps<"h2"> & { as?: "h2" \| "h3" })`<br>`CardAction({ className, ...props }: React.ComponentProps<"div">)`<br>`CardDescription({ className, ...props }: React.ComponentProps<"div">)`<br>`CardContent({ className, ...props }: React.ComponentProps<"div">)` |
| Variants and sizes | – |
| States | none in props |
| Measured | `card`: 390 px 169–350 × 85–722 px, font 16px/400, radius 16px, 0px (27 seen); 1440 px 271–1120 × 104–792 px, font 16px/400, radius 16px (31 seen)<br>`card-header`: 390 px 348–348 × 31–119 px, font 16px/400, radius 0px (13 seen); 1440 px 375–1118 × 30–90 px, font 16px/400, radius 0px (17 seen)<br>`card-title`: 390 px 188–316 × 23–23 px, font 17px/600, radius 0px (13 seen); 1440 px 175–1070 × 22–22 px, font 16px/600, radius 0px (17 seen)<br>`card-description`: 390 px 188–316 × 22–88 px, font 15px/400, radius 0px (10 seen); 1440 px 175–1070 × 20–60 px, font 14px/400, radius 0px (14 seen)<br>`card-content`: 390 px 167–350 × 22–584 px, font 16px/400, 15px/400, radius 0px (27 seen); 1440 px 269–1120 × 20–668 px, font 16px/400, 14px/400, radius 0px (31 seen) |
| Used by | 16 routes, including `/dashboard`, `/dashboard/analytics`, `/dashboard/feedback`, `/dashboard/loyalty`, `/dashboard/profile`, `/dashboard/settings/account`, `/dashboard/staff`, `/super-admin`, `/super-admin/brand-page`, `/super-admin/categories`, `/super-admin/payment-settings`, `/super-admin/plans` |

### components/ui/checkbox.tsx

| | |
|---|---|
| What it is | shadcn Checkbox (Radix): square check control with a check icon when on. *(written from the code)* |
| Kind | client component, 29 lines |
| Exports | `Checkbox` |
| Props | `Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>)` |
| Variants and sizes | – |
| States | Radix `data-state` (open/closed, checked/unchecked) |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/broadcasts`, `/dashboard/loyalty`, `/dashboard/menu`, `/dashboard/staff`, `/me/card/[slug]`, `/orders/[id]` |

### components/ui/dialog.tsx

| | |
|---|---|
| What it is | shadcn Dialog (Radix), changed for Mooko: on phones it opens as a page sheet; includes `DialogCancel`. Overlay and content at z-index 50. *(written from the code)* |
| Kind | client component, 252 lines |
| Exports | `Dialog`, `DialogCancel`, `DialogClose`, `DialogContent`, `DialogDescription`, `DialogFooter`, `DialogHeader`, `DialogOverlay`, `DialogPortal`, `DialogTitle`, `DialogTrigger` |
| Props | `Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>)`<br>`DialogCancel({ onClick, ...props }: React.ComponentProps<typeof Button>)`<br>`DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>)`<br>`DialogContent({ className, children, showCloseButton = true, phoneCancel = true, dirty = false, onDirtyClose, onEscapeKeyDown, onInteractOutside, ...props }: React.ComponentProps<typeof DialogPrimitive.Content> & { showCloseButton?: boolean phoneCancel?: boolean dirty?: boo …)`<br>`DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>)`<br>`DialogFooter({ className, showCloseButton = false, children, ...props }: React.ComponentProps<"div"> & { showCloseButton?: boolean })`<br>`DialogHeader({ className, ...props }: React.ComponentProps<"div">)`<br>`DialogOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>)`<br>`DialogPortal({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>)`<br>`DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>)`<br>`DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>)` |
| Variants and sizes | – |
| States | Radix `data-state` (open/closed, checked/unchecked) |
| Measured | `dialog-trigger`: 390 px 91–350 × 48–95 px, font 15px/600, 16px/400, 16px/600, radius 12px, 16px (3 seen); 1440 px 91–363 × 44–638 px, font 16px/600, 16px/400, radius 12px, 16px (3 seen) |
| Used by | `/dashboard/menu`, `/dashboard/orders`, `/dashboard/profile`, `/dashboard/qr`, `/dashboard/staff`, `/staff` |

### components/ui/dropdown-menu.tsx

| | |
|---|---|
| What it is | shadcn DropdownMenu (Radix): menus, items, checkbox and radio items, labels, separators, sub-menus. *(written from the code)* |
| Kind | client component, 212 lines |
| Exports | `DropdownMenu`, `DropdownMenuPortal`, `DropdownMenuTrigger`, `DropdownMenuContent`, `DropdownMenuGroup`, `DropdownMenuLabel`, `DropdownMenuItem`, `DropdownMenuCheckboxItem`, `DropdownMenuRadioGroup`, `DropdownMenuRadioItem`, `DropdownMenuSeparator`, `DropdownMenuShortcut`, `DropdownMenuSub`, `DropdownMenuSubTrigger`, `DropdownMenuSubContent` |
| Props | `DropdownMenu({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Root>)`<br>`DropdownMenuPortal({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Portal>)`<br>`DropdownMenuTrigger({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Trigger>)`<br>`DropdownMenuContent({ className, sideOffset = 4, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Content>)`<br>`DropdownMenuGroup({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Group>)`<br>`DropdownMenuLabel({ className, inset, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Label> & { inset?: boolean })`<br>`DropdownMenuItem({ className, inset, variant = "default", ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Item> & { inset?: boolean variant?: "default" \| "destructive" })`<br>`DropdownMenuCheckboxItem({ className, children, checked, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem>)`<br>`DropdownMenuRadioGroup({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.RadioGroup>)`<br>`DropdownMenuRadioItem({ className, children, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.RadioItem>)`<br>`DropdownMenuSeparator({ className, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Separator>)`<br>`DropdownMenuShortcut({ className, ...props }: React.ComponentProps<"span">)`<br>`DropdownMenuSub({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Sub>)`<br>`DropdownMenuSubTrigger({ className, inset, children, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.SubTrigger> & { inset?: boolean })`<br>`DropdownMenuSubContent({ className, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.SubContent>)` |
| Variants and sizes | – |
| States | props: checked; Radix `data-state` (open/closed, checked/unchecked) |
| Measured | `dropdown-menu-trigger`: 390 px 40–113 × 40–44 px, font 16px/600, 15px/600, radius 12px (11 seen); 1440 px 36–110 × 36–44 px, font 16px/400, 16px/600, 14px/600, radius 12px, full (33 seen) |
| Used by | through layouts: `/dashboard layout`; `/dashboard/feedback`, `/dashboard/menu`, `/dashboard/qr`, `/super-admin/restaurants`, `/super-admin/restaurants/[id]` |

### components/ui/form-error.tsx

| | |
|---|---|
| What it is | Inline error message for a form (destructive colour, announced to screen readers). *(written from the code)* |
| Kind | server component, 12 lines |
| Exports | `FormError` |
| Props | `FormError({ message, id }: { message: string \| null \| undefined; id?: string })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/super-admin layout`; 14 routes, including `/`, `/auth/verify`, `/b/[slug]`, `/dashboard/qr`, `/dashboard/settings/billing`, `/feedback/[restaurantSlug]`, `/install`, `/login`, `/onboarding`, `/pricing`, `/privacy`, `/register` |

### components/ui/input.tsx

| | |
|---|---|
| What it is | shadcn Input: 12 px radius, `border-input` outline, 3 px focus ring. Height and font size come from `globals.css`: 48 px / 16 px below 1024 px, 36 px / 14 px on desktop; a caller's `h-*` or `text-*` class wins. *(written from the code)* |
| Kind | server component, 23 lines |
| Exports | `Input` |
| Props | `Input({ className, type, ...props }: React.ComponentProps<"input">)` |
| Variants and sizes | – |
| States | none in props |
| Measured | `input`: 390 px 229–350 × 44–48 px, font 16px/400, radius 12px, full (11 seen); 1440 px 348–1002 × 44–48 px, font 14px/400, 16px/400, radius 12px, full (19 seen) |
| Used by | through layouts: `/super-admin layout`; 32 routes, including `/`, `/auth/verify`, `/b/[slug]`, `/b/[slug]/menu`, `/dashboard/broadcasts`, `/dashboard/feedback`, `/dashboard/loyalty`, `/dashboard/loyalty/scan`, `/dashboard/menu`, `/dashboard/profile`, `/dashboard/qr`, `/dashboard/settings/account` |

### components/ui/label.tsx

| | |
|---|---|
| What it is | shadcn Label (Radix) for form controls. *(written from the code)* |
| Kind | client component, 21 lines |
| Exports | `Label` |
| Props | `Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>)` |
| Variants and sizes | – |
| States | none in props |
| Measured | `label`: 390 px 300–350 × 15–15 px, font 15px/500, radius 0px (8 seen); 1440 px 348–1086 × 14–14 px, font 14px/500, radius 0px (19 seen) |
| Used by | through layouts: `/super-admin layout`; 30 routes, including `/`, `/auth/verify`, `/dashboard/broadcasts`, `/dashboard/loyalty`, `/dashboard/loyalty/scan`, `/dashboard/menu`, `/dashboard/profile`, `/dashboard/qr`, `/dashboard/settings/account`, `/dashboard/settings/billing`, `/dashboard/staff`, `/install` |

### components/ui/segmented.tsx

| | |
|---|---|
| What it is | iOS-style segmented control for 2–4 mutually exclusive options (filters, ranges). Track: muted, rounded-xl, 4px inset. Selected segment: white with a soft shadow. Segments are 44px tall on touch screens (hit-target rule), 40px from 1024px. Callers render links (aria-current) or buttons (aria-pressed) inside the track. *(code comment)* |
| Kind | server component, 20 lines |
| Exports | `SEGMENTED_TRACK`, `segmentClass` |
| Props | – |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/analytics`, `/dashboard/broadcasts`, `/dashboard/loyalty`, `/dashboard/orders`, `/staff`, `/super-admin`, `/super-admin/restaurants/[id]` |

### components/ui/select.tsx

| | |
|---|---|
| What it is | shadcn Select (Radix): trigger, content, items, groups, labels, scroll buttons. *(written from the code)* |
| Kind | client component, 159 lines |
| Exports | `Select`, `SelectContent`, `SelectGroup`, `SelectItem`, `SelectLabel`, `SelectScrollDownButton`, `SelectScrollUpButton`, `SelectSeparator`, `SelectTrigger`, `SelectValue` |
| Props | `Select({ ...props }: React.ComponentProps<typeof SelectPrimitive.Root>)`<br>`SelectContent({ className, children, position = "item-aligned", align = "center", ...props }: React.ComponentProps<typeof SelectPrimitive.Content>)`<br>`SelectGroup({ ...props }: React.ComponentProps<typeof SelectPrimitive.Group>)`<br>`SelectItem({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Item>)`<br>`SelectLabel({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Label>)`<br>`SelectScrollDownButton({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>)`<br>`SelectScrollUpButton({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>)`<br>`SelectSeparator({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Separator>)`<br>`SelectTrigger({ className, size = "default", children, ...props }: React.ComponentProps<typeof SelectPrimitive.Trigger> & { size?: "sm" \| "default" })`<br>`SelectValue({ ...props }: React.ComponentProps<typeof SelectPrimitive.Value>)` |
| Variants and sizes | – |
| States | Radix `data-state` (open/closed, checked/unchecked) |
| Measured | `select-value`: 390 px 29–173 × 24–24 px, font 16px/400, radius 0px (5 seen); 1440 px 26–152 × 20–20 px, font 14px/400, radius 0px (6 seen)<br>`select-trigger`: 390 px 88–320 × 48–48 px, font 16px/400, radius 12px (5 seen); 1440 px 88–348 × 36–36 px, font 14px/400, radius 12px (6 seen) |
| Used by | 13 routes, including `/dashboard/loyalty`, `/dashboard/loyalty/scan`, `/dashboard/menu`, `/dashboard/profile`, `/dashboard/qr`, `/dashboard/staff`, `/me`, `/staff`, `/super-admin/brand-page`, `/super-admin/categories`, `/super-admin/plans`, `/super-admin/restaurants/[id]` |

### components/ui/sheet.tsx

| | |
|---|---|
| What it is | shadcn Sheet (Radix Dialog) from any side; on phones bottom sheets can be swiped down to close (`src/lib/sheet-mobile.ts`, `sheet-mobile.css`), whether or not the caller controls `open`. *(written from the code)* |
| Kind | client component, 256 lines |
| Exports | `Sheet`, `SheetTrigger`, `SheetClose`, `SheetContent`, `SheetHeader`, `SheetFooter`, `SheetTitle`, `SheetDescription` |
| Props | `Sheet({ open: openProp, defaultOpen, onOpenChange, ...props }: React.ComponentProps<typeof SheetPrimitive.Root>)`<br>`SheetTrigger({ ...props }: React.ComponentProps<typeof SheetPrimitive.Trigger>)`<br>`SheetClose({ ...props }: React.ComponentProps<typeof SheetPrimitive.Close>)`<br>`SheetContent({ className, children, side = "right", showCloseButton = true, swipeToDismiss = true, ...props }: React.ComponentProps<typeof SheetPrimitive.Content> & { side?: "top" \| "right" \| "bottom" \| "left" showCloseButton?: boolean /** Bottom sheets: built-in swipe-dow …)`<br>`SheetHeader({ className, ...props }: React.ComponentProps<"div">)`<br>`SheetFooter({ className, ...props }: React.ComponentProps<"div">)`<br>`SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>)`<br>`SheetDescription({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Description>)` |
| Variants and sizes | – |
| States | props: open |
| Measured | `sheet-trigger`: 390 px 44–298 × 44–92 px, font 15px/400, 16px/400, 12px/600, radius full, 12px, 0px (19 seen); 1440 px 157–170 × 44–91 px, font 16px/400, 16px/600, radius 12px (4 seen) |
| Used by | through layouts: `/dashboard layout`, `/super-admin layout`; `/`, `/b/[slug]`, `/b/[slug]/menu`, `/dashboard/feedback`, `/dashboard/menu`, `/install`, `/o/[code]`, `/pricing`, `/privacy`, `/terms` |

### components/ui/skeleton.tsx

| | |
|---|---|
| What it is | Loading placeholder. Neutral grey, not `bg-accent` (lime in this theme: loading screens were pulsing lime blocks). Pulses only when motion is allowed. Decorative: the region around it carries aria-busy / a "Loading" label. *(code comment)* |
| Kind | server component, 20 lines |
| Exports | `Skeleton` |
| Props | `Skeleton({ className, ...props }: React.ComponentProps<"div">)` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/dashboard layout`, `/super-admin layout`; 43 routes, including `/`, `/b/[slug]`, `/b/[slug]/menu`, `/b/mooko`, `/dashboard`, `/dashboard/analytics`, `/dashboard/broadcasts`, `/dashboard/feedback`, `/dashboard/loyalty`, `/dashboard/loyalty/scan`, `/dashboard/menu`, `/dashboard/orders` |

### components/ui/sonner.tsx

| | |
|---|---|
| What it is | The toast host (`Toaster`, Sonner) mounted once in the root layout at the top centre; light only, no theme provider. *(written from the code)* |
| Kind | client component, 33 lines |
| Exports | `Toaster` |
| Props | `Toaster({ ...props }: ToasterProps))` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `(root) layout` |

### components/ui/stable-text.tsx

| | |
|---|---|
| What it is | Text that swaps (e.g. "Copy" → "Copied") without changing width: every option is laid out in the same grid cell, only the current one is visible, so the box is always as wide as the longest option and nothing next to it moves. Hidden options are aria-hidden. *(code comment)* |
| Kind | server component, 20 lines |
| Exports | `StableText` |
| Props | `StableText({ value, options, className }: { value: string; options: string[]; className?: string })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/b/[slug]`, `/dashboard/profile`, `/dashboard/qr`, `/dashboard/settings/billing`, `/dashboard/staff`, `/super-admin/categories`, `/super-admin/plans`, `/super-admin/restaurants/[id]`, `/super-admin/restaurants/create` |

### components/ui/switch.tsx

| | |
|---|---|
| What it is | Sizes: "default" (iOS-size 51×31 below lg, small from lg), "sm", and "compact" (40×24 with a 20px thumb below lg, the same as "default" from lg) for dense lists. *(code comment)* |
| Kind | client component, 39 lines |
| Exports | `Switch` |
| Props | `Switch({ className, size = "default", ...props }: React.ComponentProps<typeof SwitchPrimitive.Root> & { size?: "sm" \| "default" \| "compact" })` |
| Variants and sizes | – |
| States | Radix `data-state` (open/closed, checked/unchecked) |
| Measured | `switch`: 390 px 40–51 × 24–31 px, font 13px/400, 13px/500, 16px/400, radius full (10 seen); 1440 px 32–32 × 18–18 px, font 12px/400, 12px/500, 16px/400, radius full (10 seen)<br>`switch-thumb`: 390 px 20–27 × 20–27 px, font 13px/400, 13px/500, 16px/400, radius full (10 seen); 1440 px 16–16 × 16–16 px, font 12px/400, 12px/500, 16px/400, radius full (10 seen) |
| Used by | 14 routes, including `/dashboard/feedback`, `/dashboard/loyalty`, `/dashboard/menu`, `/dashboard/profile`, `/dashboard/qr`, `/dashboard/settings/account`, `/me/card/[slug]`, `/orders/[id]`, `/staff`, `/super-admin/brand-page`, `/super-admin/categories`, `/super-admin/payment-settings` |

### components/ui/tabs.tsx

| | |
|---|---|
| What it is | One row of tabs that scrolls sideways when it doesn't fit (phones) and keeps the selected tab in view. Keyboard: ←/→ move and select, Home/End jump. Panels use `tabPanelProps(id, value)`. `end` is pinned after the tabs (e.g. "+ Category"). *(code comment)* |
| Kind | client component, 146 lines |
| Exports | `useTabParam`, `Tabs`, `tabPanelProps`, `useTabsId` |
| Props | `Tabs({ label, items, value, onChange, idBase, end, className, }: { /** Accessible name of the tab list. */ label: string items: TabItem[] value: string onChange: (value: string) => void /** Shared with `tabPanelProps` so tabs and panels reference each other. */ idB …)` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/feedback`, `/dashboard/loyalty`, `/dashboard/menu`, `/install`, `/staff` |

### components/ui/textarea.tsx

| | |
|---|---|
| What it is | shadcn Textarea: grows with its content (`field-sizing-content`), at least 112 px tall below 1024 px (`min-h-28`) and 64 px on desktop, 16 px text on phones. *(written from the code)* |
| Kind | server component, 18 lines |
| Exports | `Textarea` |
| Props | `Textarea({ className, ...props }: React.ComponentProps<"textarea">)` |
| Variants and sizes | – |
| States | none in props |
| Measured | `textarea`: 390 px not seen; 1440 px 721–721 × 64–64 px, font 14px/400, radius 12px (1 seen) |
| Used by | 15 routes, including `/`, `/dashboard/broadcasts`, `/dashboard/loyalty`, `/dashboard/menu`, `/dashboard/profile`, `/dashboard/settings/billing`, `/install`, `/pricing`, `/privacy`, `/super-admin/brand-page`, `/super-admin/categories`, `/super-admin/payment-settings` |

### components/ui/tooltip.tsx

| | |
|---|---|
| What it is | shadcn Tooltip (Radix); the dashboard and Super Admin layouts wrap pages in `TooltipProvider` (200 ms delay in the dashboard). *(written from the code)* |
| Kind | client component, 44 lines |
| Exports | `Tooltip`, `TooltipTrigger`, `TooltipContent`, `TooltipProvider` |
| Props | `Tooltip({ ...props }: React.ComponentProps<typeof TooltipPrimitive.Root>)`<br>`TooltipTrigger({ ...props }: React.ComponentProps<typeof TooltipPrimitive.Trigger>)`<br>`TooltipContent({ className, sideOffset = 0, children, ...props }: React.ComponentProps<typeof TooltipPrimitive.Content>)`<br>`TooltipProvider({ delayDuration = 0, ...props }: React.ComponentProps<typeof TooltipPrimitive.Provider>)` |
| Variants and sizes | – |
| States | Radix `data-state` (open/closed, checked/unchecked) |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/dashboard layout`, `/super-admin layout`; `/dashboard/analytics`, `/dashboard/loyalty`, `/super-admin`, `/super-admin/restaurants/[id]` |

## Dashboard (`src/components/dashboard`)

23 files.

### components/dashboard/auto-refresh.tsx

| | |
|---|---|
| What it is | Keeps a server-rendered page current: re-fetches its server data every `intervalMs` while the tab is visible, and right away when the owner comes back to the tab. Client state (open dialogs, typed text) survives a refresh. Renders nothing. *(code comment)* |
| Kind | client component, 36 lines |
| Exports | `AutoRefresh` |
| Props | `AutoRefresh({ intervalMs = 15_000 }: { intervalMs?: number })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard` |

### components/dashboard/copy-icon-button.tsx

| | |
|---|---|
| What it is | Icon-only copy button; announces "Link copied" to screen readers. *(code comment)* |
| Kind | client component, 33 lines |
| Exports | `CopyIconButton` |
| Props | `CopyIconButton({ value, label, className }: { value: string; label: string; className?: string })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard`, `/dashboard/profile` |

### components/dashboard/copy-link-button.tsx

| | |
|---|---|
| What it is | Round 32 px ghost icon button that copies a link; its accessible name switches between "Copy link" and "Link copied". If the clipboard is blocked the link is shown beside it for manual copying. *(written from the code)* |
| Kind | client component, 31 lines |
| Exports | `CopyLinkButton` |
| Props | `CopyLinkButton({ url }: { url: string })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard`, `/dashboard/menu`, `/dashboard/profile`, `/super-admin/brand-page` |

### components/dashboard/dashboard-chrome.tsx

| | |
|---|---|
| What it is | Sidebar (desktop) + top bar with drawer (mobile). Reads the session → render in <Suspense>. *(code comment)* |
| Kind | server component, 134 lines |
| Exports | `DashboardChrome`, `DashboardChromeSkeleton` |
| Props | `DashboardChrome()`<br>`DashboardChromeSkeleton()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/dashboard layout` |

### components/dashboard/feedback-bars.tsx

| | |
|---|---|
| What it is | Feedback received per day (restaurant's calendar), last 30 days. Text summary for screen readers. Drag a finger (or the mouse with a button held) across the bars to read a day in the middle label; desktop hover keeps the native title tooltips. *(code comment)* |
| Kind | client component, 90 lines |
| Exports | `FeedbackBars` |
| Props | `FeedbackBars({ days }: { days: { day: string; count: number }[] })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard` |

### components/dashboard/hero-week.tsx

| | |
|---|---|
| What it is | "Last 7 days" inside the home hero: four stat tiles. Desktop explains them with hover tooltips (title); below lg an (i) button opens the same text as a panel. Both read `definition`, so the tooltip and the panel can't drift apart. *(code comment)* |
| Kind | client component, 73 lines |
| Exports | `HeroWeek` |
| Props | `HeroWeek({ stats }: { stats: HeroStat[] })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard` |

### components/dashboard/home-hero.tsx

| | |
|---|---|
| What it is | Black strip at the top of the dashboard home: the page's H1 (Home), logo, name, page status, the page link (the only one on Home) with Edit profile, and the last 7 days at a glance. *(code comment)* |
| Kind | server component, 152 lines |
| Exports | `HomeHero` |
| Props | `HomeHero({ name, slug, logoUrl, address, status, tone, live, note, stats, }: { name: string slug: string logoUrl: string \| null address: string \| null status: string tone: Tone live: boolean /** Why the page is not live, when it is not. */ note?: string stats: HeroStat …)` |
| Variants and sizes | – |
| States | props: live, status |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard` |

### components/dashboard/live-preview.tsx

| | |
|---|---|
| What it is | Desktop-only side panel: the live guest page in a (view-only) iPhone 17 frame, and below it the page's QR code with Copy link and Preview. Only shown when the page is actually public. *(code comment)* |
| Kind | server component, 69 lines |
| Exports | `LivePreview` |
| Props | `LivePreview({ slug, live, version, page = "", }: { slug: string live: boolean version?: string /** Which guest page the phone shows: the profile page, or its menu. The QR always opens the profile page. */ page?: "" \| "/menu" })` |
| Variants and sizes | – |
| States | props: live |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard`, `/dashboard/menu`, `/dashboard/profile`, `/super-admin/brand-page` |

### components/dashboard/mobile-nav.tsx

| | |
|---|---|
| What it is | Navigation sheet. `variant="sheet"` (the tab bar's "More"): rises from the bottom, where the tap was, and lists only what the tab bar doesn't show, as large grouped rows, then the account card. `"drawer"` (no restaurant yet, no tab bar): the full list from the left. *(code comment)* |
| Kind | client component, 73 lines |
| Exports | `MobileNav` |
| Props | `MobileNav({ groups, badges, header, footer, trigger, variant = "drawer", }: { groups: NavGroup[] badges?: NavBadges header?: ReactNode footer?: ReactNode /** Custom trigger (e.g. the tab bar's "More"); defaults to a menu icon button. */ trigger?: ReactNode variant?: "dr …)` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/dashboard layout` |

### components/dashboard/nav-badges.ts

| | |
|---|---|
| What it is | Not a component: `getUnreadFeedbackCount`, the unread-feedback count for the nav badge and the top-bar bell (one RLS-scoped query per request). *(written from the code)* |
| Kind | module (.ts), 15 lines |
| Exports | `getUnreadFeedbackCount` |
| Props | – |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/dashboard layout` |

### components/dashboard/nav-config.ts

| | |
|---|---|
| What it is | Not a component: the dashboard navigation data (`NAV_GROUPS`), the active-link rule (`isNavActive`) and the per-role filter (`navForRole`). *(written from the code)* |
| Kind | module (.ts), 78 lines |
| Exports | `NAV_GROUPS`, `isNavActive`, `navForRole` |
| Props | – |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/dashboard layout` |

### components/dashboard/nav-links.tsx

| | |
|---|---|
| What it is | The dashboard navigation list built from `NavGroup`s, with badges; used by the desktop sidebar and the phone "More" sheet (`variant`), which can leave out pages the tab bar already shows (`exclude`). *(written from the code)* |
| Kind | client component, 141 lines |
| Exports | `NavLinks` |
| Props | `NavLinks({ groups, badges = {}, onNavigate, exclude, variant = "sidebar", }: { groups: NavGroup[] badges?: NavBadges onNavigate?: () => void /** Pages to leave out (the phone "More" sheet skips what the tab bar already shows). */ exclude?: readonly string[] /** "list": …)` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/dashboard layout` |

### components/dashboard/page-skeletons.tsx

| | |
|---|---|
| What it is | Loading placeholders shaped like each dashboard and Super Admin page (21 exports, from `HeaderSkeleton` to `AdminUsersSkeleton`). *(written from the code)* |
| Kind | server component, 661 lines |
| Exports | `HeaderSkeleton`, `PageSkeleton`, `DashboardHomeSkeleton`, `AnalyticsSkeleton`, `TeamListSkeleton`, `FeedbackSkeleton`, `MenuEditorSkeleton`, `ProfileEditorSkeleton`, `QrSkeleton`, `QrPrintSkeleton`, `SettingsHubSkeleton`, `AccountSkeleton`, `BillingSkeleton`, `AdminOverviewSkeleton`, `AdminFeedSkeleton`, `AdminTableSkeleton`, `AdminCardListSkeleton`, `AdminFormsSkeleton`, `AdminRestaurantSkeleton`, `AdminPaymentSkeleton`, `AdminUsersSkeleton` |
| Props | `HeaderSkeleton({ description = true, action = false, back = false }: { description?: boolean; action?: boolean; back?: boolean })`<br>`PageSkeleton()`<br>`DashboardHomeSkeleton()`<br>`AnalyticsSkeleton()`<br>`TeamListSkeleton({ grid = false }: { grid?: boolean })`<br>`FeedbackSkeleton()`<br>`MenuEditorSkeleton()`<br>`ProfileEditorSkeleton()`<br>`QrSkeleton()`<br>`QrPrintSkeleton()`<br>`SettingsHubSkeleton()`<br>`AccountSkeleton()`<br>`BillingSkeleton()`<br>`AdminOverviewSkeleton()`<br>`AdminFeedSkeleton()`<br>`AdminTableSkeleton()`<br>`AdminCardListSkeleton({ action = false, tall = false, search = false }: { action?: boolean; tall?: boolean; search?: boolean })`<br>`AdminFormsSkeleton({ tabs = false, cards = 2, narrow = false, action = false }: { tabs?: boolean; cards?: number; narrow?: boolean; action?: boolean })`<br>`AdminRestaurantSkeleton()`<br>`AdminPaymentSkeleton()`<br>`AdminUsersSkeleton()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/super-admin layout`; 32 routes, including `/dashboard`, `/dashboard/analytics`, `/dashboard/broadcasts`, `/dashboard/feedback`, `/dashboard/loyalty`, `/dashboard/loyalty/scan`, `/dashboard/menu`, `/dashboard/orders`, `/dashboard/profile`, `/dashboard/qr`, `/dashboard/qr/print`, `/dashboard/settings` |

### components/dashboard/page-states.tsx

| | |
|---|---|
| What it is | Page furniture shared by dashboard and Super Admin pages: `PageHeader` (H1, description, actions; 32 px extrabold below 1024 px, 30 px bold on desktop), `EmptyState`, `NoRestaurantState`, `ForbiddenState`, `PageSkeleton` and the `PAGE_TITLE` class. *(written from the code)* |
| Kind | server component, 127 lines |
| Exports | `PAGE_TITLE`, `PageHeader`, `EmptyState`, `NoRestaurantState`, `ForbiddenState`, `PageSkeleton` |
| Props | `PageHeader({ title, description, actions, compact = false, actionsClassName, }: { title: string description?: ReactNode actions?: ReactNode /** Extra classes for the actions wrapper (default layout only). */ actionsClassName?: string /** * Phones (below sm): title and ac …)`<br>`EmptyState({ icon, title, body, action, compactOnPhone = false, }: { icon: ReactNode title: string body: ReactNode action?: ReactNode /** Phones (below sm): tighter padding and the guest-menu type scale. Unchanged from sm up. */ compactOnPhone?: boolean })`<br>`NoRestaurantState({ isAdmin }: { isAdmin: boolean })`<br>`ForbiddenState()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/super-admin layout`; 32 routes, including `/dashboard`, `/dashboard/analytics`, `/dashboard/broadcasts`, `/dashboard/feedback`, `/dashboard/loyalty`, `/dashboard/loyalty/scan`, `/dashboard/menu`, `/dashboard/orders`, `/dashboard/profile`, `/dashboard/qr`, `/dashboard/qr/print`, `/dashboard/settings` |

### components/dashboard/preview-frame.tsx

| | |
|---|---|
| What it is | The guest page inside an iPhone 17 frame. The page lays out at the real 402×874 screen size; the whole phone is then scaled (`--preview-scale`, set on <html>) to fit the window height, so it matches a real iPhone 17 at any desktop size. View-only: links inside the preview don't navigate, so it always shows the restaurant page. Framing is same-origin only (see next.config.ts); framed views aren't counted as visits. `version` (the restaurant's updated_at) reloads the frame after each save, so edits show at once. *(code comment)* |
| Kind | client component, 97 lines |
| Exports | `PreviewFrame` |
| Props | `PreviewFrame({ slug, version, page = "" }: { slug: string; version?: string; page?: "" \| "/menu" })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard`, `/dashboard/menu`, `/dashboard/profile`, `/super-admin/brand-page` |

### components/dashboard/print-button.tsx

| | |
|---|---|
| What it is | 44 px button with a printer icon that calls `window.print()`; label defaults to "Print". *(written from the code)* |
| Kind | client component, 13 lines |
| Exports | `PrintButton` |
| Props | `PrintButton({ label = "Print" }: { label?: string })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/qr/print` |

### components/dashboard/restaurant-switcher.tsx

| | |
|---|---|
| What it is | Dropdown in the dashboard chrome that switches the active restaurant (logo avatar, name, check mark on the current one); posts the chosen `restaurantId` to a server action. *(written from the code)* |
| Kind | client component, 134 lines |
| Exports | `RestaurantSwitcher` |
| Props | `RestaurantSwitcher({ options, activeId, variant = "card", }: { options: Option[] activeId: string /** "bar": the phone header's title button (name + chevron; plain text with one restaurant). */ variant?: "card" \| "bar" })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/dashboard layout` |

### components/dashboard/settings-back.tsx

| | |
|---|---|
| What it is | Back link for pages that live under the Settings hub (profile, branches, team, billing…). *(code comment)* |
| Kind | server component, 16 lines |
| Exports | `SettingsBack` |
| Props | `SettingsBack()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/profile`, `/dashboard/settings/account`, `/dashboard/settings/billing`, `/dashboard/staff` |

### components/dashboard/share-icon-button.tsx

| | |
|---|---|
| What it is | Icon-only share button, shown only where the browser can share (phones, some tablets). Hidden in the server HTML and on first render, so hydration matches; then revealed if navigator.share exists. *(code comment)* |
| Kind | client component, 44 lines |
| Exports | `ShareIconButton` |
| Props | `ShareIconButton({ title, url, label, className, }: { title: string url: string label: string className?: string })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard` |

### components/dashboard/tab-bar.tsx

| | |
|---|---|
| What it is | iOS-style bottom tab bar for phones/tablets. Shows only the pages this role can open; everything else lives under "More" (the full navigation sheet). *(code comment)* |
| Kind | client component, 138 lines |
| Exports | `TAB_HREFS`, `TabBar`, `MoreTabButton` |
| Props | `TabBar({ groups, badges = {}, more, }: { groups: NavGroup[] badges?: NavBadges /** The navigation sheet, triggered by <MoreTabButton />. */ more: ReactNode })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/dashboard layout` |

### components/dashboard/top-bar-menus.tsx

| | |
|---|---|
| What it is | Bell with the unread-feedback count; opens the five newest unread entries. *(code comment)* |
| Kind | client component, 116 lines |
| Exports | `FeedbackBell`, `AccountMenu` |
| Props | `FeedbackBell({ unread, items, timeZone }: { unread: number; items: BellItem[]; timeZone: string })`<br>`AccountMenu({ name, email }: { name: string \| null; email: string \| null })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/dashboard layout` |

### components/dashboard/top-bar-status.ts

| | |
|---|---|
| What it is | Not a component: `pageNote` and `nextNote`, the texts the desktop top bar shows (the page's state, then the next thing to do), from real data only. *(written from the code)* |
| Kind | module (.ts), 71 lines |
| Exports | `pageNote`, `nextNote` |
| Props | – |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/dashboard layout` |

### components/dashboard/top-bar.tsx

| | |
|---|---|
| What it is | Desktop top bar (≥1024px), pinned to the top while the page scrolls: on the left the page's status and the one thing to do next (payment review, trial days left, next setup step); on the right the new-feedback bell and account menu. Phones keep the compact header and the bottom tab bar. Reads the session → render in <Suspense>. *(code comment)* |
| Kind | server component, 108 lines |
| Exports | `DashboardTopBar`, `DashboardTopBarSkeleton` |
| Props | `DashboardTopBar()`<br>`DashboardTopBarSkeleton()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/dashboard layout` |

## Marketing (`src/components/marketing`)

19 files.

### components/marketing/blocks.tsx

| | |
|---|---|
| What it is | Shared marketing building blocks: `MarketingShell` (header, footer, contact panel, scroll reveal), `PageIntro`, `CtaBand`, and class strings `CARD`, `LIME_CTA`, `OUTLINE_CTA`, `EYEBROW`. *(written from the code)* |
| Kind | server component, 81 lines |
| Exports | `CARD`, `LIME_CTA`, `OUTLINE_CTA`, `EYEBROW`, `MarketingShell`, `PageIntro`, `CtaBand` |
| Props | `MarketingShell({ children, after }: { children: ReactNode; after?: ReactNode })`<br>`PageIntro({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode })`<br>`CtaBand()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/`, `/install`, `/pricing`, `/privacy`, `/terms` |

### components/marketing/contact-sheet.tsx

| | |
|---|---|
| What it is | Contact panel: full screen on phones, a right-side sheet from 640px. Opens whenever the URL hash becomes #contact, so every "Contact" link (header, footer, Chain plan, old /contact redirect) is a plain link that also works without JS (it lands at the top of the page). Radix Dialog gives Esc to close, a focus trap and focus return. *(code comment)* |
| Kind | client component, 109 lines |
| Exports | `ContactSheet` |
| Props | `ContactSheet()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/`, `/install`, `/pricing`, `/privacy`, `/terms` |

### components/marketing/feature-pile.tsx

| | |
|---|---|
| What it is | Hero feature tags as a physics pile (owner 2026-12-11, after Framer's "PhysicsTagPile"). The server renders the tags as a static, slightly tumbled pile, so the first paint is complete and nothing shifts. Owner: no drop-in; the resting pile is what loads. When the box first scrolls into view, matter-js is loaded (dynamic import, not in the initial bundle) and takes over each tag at the exact spot it was drawn, asleep, so nothing moves. Tags can then be grabbed and thrown (pointer events on each tag, so swiping the empty tray still scrolls the page on phones). The loop stops while everything is asleep or the box is off screen. Under prefers-reduced-motion the static pile stays. *(code comment)* |
| Kind | client component, 263 lines |
| Exports | `FeaturePile` |
| Props | `FeaturePile()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/` |

### components/marketing/hero-phone.tsx

| | |
|---|---|
| What it is | Hero phone (aria-hidden, live-coded): the guest profile from /b/[slug] with the sample café, at a 390px design width scaled by 0.805, plus the Wi-Fi sheet and the separate menu page for the 16s loop in hero-phone.css. Markup and classes mirror src/app/b/[slug]/page.tsx and the menu page; the real components need live restaurant data and server actions, so this is a static copy. Keep it in step when the guest page changes. *(code comment)* |
| Kind | server component, 436 lines |
| Exports | `HeroPhone` |
| Props | `HeroPhone()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/` |

### components/marketing/home-client.tsx

| | |
|---|---|
| What it is | WAI-ARIA tabs (arrow keys, Home/End) that filter the six sample dishes. *(code comment)* |
| Kind | client component, 215 lines |
| Exports | `MenuTabs`, `CopyWifiButton`, `HowSteps` |
| Props | `MenuTabs()`<br>`CopyWifiButton()`<br>`HowSteps({ steps }: { steps: { title: string; body: string }[] })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/` |

### components/marketing/home.tsx

| | |
|---|---|
| What it is | The home page sections, one export each: `Hero`, `Ticker`, `Founder`, `WhyMooko`, `HowItWorks`, `GuestPage`, `PrivateFeedback`, `OwnerDashboard`, `Pricing`, `Faq`, `Closing`. *(written from the code)* |
| Kind | server component, 840 lines |
| Exports | `Hero`, `Ticker`, `Founder`, `WhyMooko`, `HowItWorks`, `GuestPage`, `PrivateFeedback`, `OwnerDashboard`, `Pricing`, `Faq`, `Closing` |
| Props | `Hero()`<br>`Ticker()`<br>`Founder()`<br>`WhyMooko()`<br>`HowItWorks()`<br>`GuestPage()`<br>`PrivateFeedback()`<br>`OwnerDashboard()`<br>`Pricing()`<br>`Faq()`<br>`Closing()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/` |

### components/marketing/legal-page.tsx

| | |
|---|---|
| What it is | Privacy / Terms in the website's editorial look (MarketingShell + PageIntro): a short "In short" card, an "On this page" list (sticky on desktop, a fold-out on phones, no JavaScript), the sections, and a contact card. Every section heading is linkable. *(code comment)* |
| Kind | server component, 138 lines |
| Exports | `LegalPage`, `LegalSection` |
| Props | `LegalPage({ title, updated, lead, summary, sections, contactLabel, related, children, }: { title: string updated: string lead: ReactNode summary: string[] sections: LegalSectionLink[] contactLabel: string related: { href: string; label: string } children: ReactNode })`<br>`LegalSection({ id, title, children }: LegalSectionLink & { children: ReactNode })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/privacy`, `/terms` |

### components/marketing/mobile-site-menu.tsx

| | |
|---|---|
| What it is | ≤760px menu: a full-screen black sheet. Big numbered links rise in one after another, the current page is marked with a lime dot, then Get started / Sign in and a WhatsApp row. Motion: the shared `.rise` stagger (off under reduced motion). *(code comment)* |
| Kind | client component, 112 lines |
| Exports | `MobileSiteMenu` |
| Props | `MobileSiteMenu({ links }: { links: { href: string; label: string }[] })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/`, `/install`, `/pricing`, `/privacy`, `/terms` |

### components/marketing/offscreen-pause.tsx

| | |
|---|---|
| What it is | Perf (2026-12-11): pauses the home page's infinite CSS animations while they are off screen, so the browser stops repainting things nobody can see. It only sets `data-offscreen`; the `animation-play-state: paused` rule lives in globals.css. Paused animations keep their exact position, so the hero phone's synced 16s loop resumes in step. Renders nothing. *(code comment)* |
| Kind | client component, 37 lines |
| Exports | `OffscreenPause` |
| Props | `OffscreenPause()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/` |

### components/marketing/product-ui.tsx

| | |
|---|---|
| What it is | Small mock UI pieces for marketing pictures: `IconTile` (black rounded tile with a lime glyph), `BrowserFrame`, `Switch` (a drawn switch, not a control). *(written from the code)* |
| Kind | server component, 70 lines |
| Exports | `IconTile`, `BrowserFrame`, `Switch` |
| Props | `IconTile({ icon: Icon, size = "md", round = false }: { icon: IconComponent; size?: "sm" \| "md"; round?: boolean })`<br>`BrowserFrame({ children, url, dark = false, className }: { children: ReactNode; url: string; dark?: boolean; className?: string })`<br>`Switch({ on }: { on: boolean })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/` |

### components/marketing/reveal-once.tsx

| | |
|---|---|
| What it is | Subtle scroll reveal (12px fade-up, once only) for every `.reveal-once` element on the page. Without JS, or with reduced motion, nothing is hidden: the hidden start state only applies once <html> has `data-reveal`, which this sets. Elements already on screen are shown in the same layout pass, so nothing above the fold flickers. *(code comment)* |
| Kind | client component, 37 lines |
| Exports | `RevealOnce` |
| Props | `RevealOnce()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/`, `/install`, `/pricing`, `/privacy`, `/terms` |

### components/marketing/sample.ts

| | |
|---|---|
| What it is | The one fictional sample café used in every marketing mockup (owner brief 2026-12-10, "Direction B: editorial"). Invented name and generic address: not a real business. Display strings only; no ratings, review counts or customer stats. *(code comment)* |
| Kind | module (.ts), 95 lines |
| Exports | `SAMPLE`, `SAMPLE_PHOTOS`, `SAMPLE_DISHES`, `SOLD_OUT_DISH`, `SAMPLE_KPIS`, `SAMPLE_BARS` |
| Props | `SOLD_OUT_DISH(d))` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/` |

### components/marketing/section-nav.tsx

| | |
|---|---|
| What it is | Header links for the one-page site. On the home page it highlights the section in view (scroll-spy); elsewhere the links simply go to "/#section". Every `main section[id]` is watched, not only the linked ones: while a section without a header link (founder note, feedback, analytics…) is in view nothing is highlighted, instead of the last linked section staying lit. *(code comment)* |
| Kind | client component, 69 lines |
| Exports | `SectionNav` |
| Props | `SectionNav({ links }: { links: { href: string; label: string }[] })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/`, `/install`, `/pricing`, `/privacy`, `/terms` |

### components/marketing/sections.tsx

| | |
|---|---|
| What it is | Pricing blocks used on `/` and `/pricing`: `PlanCards` (async, streamed; three across from 1,025 px, a horizontal row below, a stack on `/pricing`), `BillingExplainer`, `PricingFaq`. *(written from the code)* |
| Kind | server component, 261 lines |
| Exports | `PlanCards`, `BillingExplainer`, `PricingFaq` |
| Props | `PlanCards({ stacked = false }: { stacked?: boolean } = {})`<br>`BillingExplainer()`<br>`PricingFaq()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/`, `/pricing` |

### components/marketing/site-header.tsx

| | |
|---|---|
| What it is | Header (editorial.css `.ed-header`): sticky, canvas at 96%, 1px hairline. Section links on the home page, Pricing is its own page, Contact opens the contact panel (ContactSheet, via the #contact hash) on any page. <1180px: links move into the menu sheet; ≤640px: Sign in hides. The bar shows 4 section links (UX audit Step 1); FAQ and Updates stay in the menu sheet and footer. *(code comment)* |
| Kind | server component, 137 lines |
| Exports | `SITE_LINKS`, `SiteHeader`, `SiteFooter` |
| Props | `SiteHeader()`<br>`SiteFooter()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/`, `/install`, `/pricing`, `/privacy`, `/terms` |

### components/marketing/site-intro.tsx

| | |
|---|---|
| What it is | Home page intro, first visit of a session only (~1.3s; styles in editorial.css `.ed-intro`): the static logo rises out of a mask, a tagline runs along the bottom with a lime progress hairline, the content lifts away, then a two-layer wipe (black, then lime) reveals the page and the hero animates in. The inline script runs before paint and sets html[data-site-intro="play"]; without it (repeat visits, reduced motion, no JS) the overlay is display:none. The attribute is removed after 7s, so client-side navigation back to "/" does not replay it. The overlay never blocks input (pointer-events: none) and is aria-hidden. *(code comment)* |
| Kind | server component, 40 lines |
| Exports | `SiteIntro` |
| Props | `SiteIntro()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/` |

### components/marketing/sticky-cta.tsx

| | |
|---|---|
| What it is | Phones (≤640px), home page only: a floating pill bar 12px above the bottom with "Start free trial" and a WhatsApp button. Appears once the hero (#hero) has scrolled away; hides while the footer is on screen (the footer also has bottom padding on phones, see `.ed-footer`). *(code comment)* |
| Kind | client component, 60 lines |
| Exports | `StickyCta` |
| Props | `StickyCta()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/` |

### components/marketing/updates-sheet.tsx

| | |
|---|---|
| What it is | Product updates panel (owner 2026-12-10: opens as a dialog, no separate page). Full screen on phones, a right-side sheet from 640px. Opens whenever the URL hash becomes #updates, so every "Updates" link is a plain link; the old /updates URL redirects to /#updates. Content: src/config/updates.ts. *(code comment)* |
| Kind | client component, 88 lines |
| Exports | `UpdatesSheet` |
| Props | `UpdatesSheet()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/`, `/install`, `/pricing`, `/privacy`, `/terms` |

### components/marketing/whatsapp-icon.tsx

| | |
|---|---|
| What it is | WhatsApp glyph (same one the guest page uses), sized by className. Decorative. *(code comment)* |
| Kind | server component, 7 lines |
| Exports | `WhatsAppIcon` |
| Props | `WhatsAppIcon({ className = "size-5" }: { className?: string })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/`, `/install`, `/pricing`, `/privacy`, `/terms` |

## PWA (`src/components/pwa`)

5 files.

### components/pwa/install-card.tsx

| | |
|---|---|
| What it is | Optional "install the app" card for the dashboard. Hidden when already installed or dismissed. Uses the native prompt where the browser offers one; otherwise links to the instructions page (iPhone needs Share → Add to Home Screen). *(code comment)* |
| Kind | client component, 44 lines |
| Exports | `InstallCard` |
| Props | `InstallCard()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard`, `/dashboard/settings` |

### components/pwa/install-store.ts

| | |
|---|---|
| What it is | Tiny external store for PWA install state. Captures Chrome/Edge/Samsung's `beforeinstallprompt` as early as possible (this module is imported by the root layout's registrar) so a later click can show the native install dialog. *(code comment)* |
| Kind | module (.ts), 110 lines |
| Exports | `installStore` |
| Props | – |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard`, `/dashboard/settings`, `/install` |

### components/pwa/service-worker.tsx

| | |
|---|---|
| What it is | Registers /sw.js in production. When a new version is waiting, asks the user before switching (never reloads under them mid-task). *(code comment)* |
| Kind | client component, 81 lines |
| Exports | `ServiceWorkerRegistrar`, `clearRuntimeCaches` |
| Props | `ServiceWorkerRegistrar()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `(root) layout`, `/dashboard layout`, `/super-admin layout` |

### components/pwa/sign-out-button.tsx

| | |
|---|---|
| What it is | Sign-out form that also clears the service worker's runtime caches on this device. *(code comment)* |
| Kind | client component, 48 lines |
| Exports | `SignOutButton` |
| Props | `SignOutButton({ className, variant = "ghost", size, children, }: { className?: string variant?: "ghost" \| "outline" size?: "sm" \| "default" children: ReactNode })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/dashboard layout`, `/super-admin layout` |

### components/pwa/standalone-redirect.tsx

| | |
|---|---|
| What it is | The installed app (home-screen icon) opens the owner area, not the marketing site. The manifest's start_url is /dashboard, but iPhones and icons added before that change can still open "/": send them on. Signed-out users are redirected from /dashboard to /login, which links to registration. Only on launch (once per app session), so "Back to site" inside the app still shows the website. *(code comment)* |
| Kind | client component, 32 lines |
| Exports | `StandaloneRedirect` |
| Props | `StandaloneRedirect()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/` |

## Other shared components (`src/components`)

16 files.

### components/auth-shell.tsx

| | |
|---|---|
| What it is | Register / sign-in layout (owner 2026-12-10): ≥1024px a lime brand panel on the left and the form on the right; phones get the form alone on the canvas. Forms themselves are unchanged. *(code comment)* |
| Kind | server component, 98 lines |
| Exports | `AuthShell`, `AUTH_LINK` |
| Props | `AuthShell({ step, title, intro, points, children, footer, }: { /** e.g. [1, 2] renders "Step 1 of 2" with a two-part progress bar. */ step?: [number, number] title: string intro: ReactNode /** Short true facts for the brand panel (desktop only). */ points: string[] chil …)` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/auth/verify`, `/login`, `/register` |

### components/auth/auth-shell.tsx

| | |
|---|---|
| What it is | Centered, mobile-first frame for sign-in screens. *(code comment)* |
| Kind | server component, 32 lines |
| Exports | `AuthShell` |
| Props | `AuthShell({ title, description, children, footer, }: { title: string description?: ReactNode children: ReactNode footer?: ReactNode })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/onboarding` |

### components/brand/logo.tsx

| | |
|---|---|
| What it is | Mooko wordmark from /logo/logo.svg (black text, animated lime O's). Height 1em so it scales with surrounding text ("Powered by", headers…). `inverted` for dark backgrounds: invert swaps black→white, hue-rotate(180°) puts the lime back on the wheel after the invert. `still` uses /logo/logo-static.svg (rings fully drawn, no animation) for always-visible chrome. *(code comment)* |
| Kind | server component, 39 lines |
| Exports | `Logo` |
| Props | `Logo({ className, inverted = false, still = false, onDark = false, eager = false, }: { className?: string inverted?: boolean still?: boolean /** White letters with the true lime rings (logo-white*.svg), for dark backgrounds. Clearer than `inverted`. */ onDark?: boo …)` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `(root) not-found`, `/b/[slug] not-found`, `/dashboard layout`, `/super-admin layout`; 20 routes, including `/`, `/auth/verify`, `/b/[slug]`, `/b/[slug]/menu`, `/b/mooko`, `/feedback/[restaurantSlug]`, `/install`, `/login`, `/me`, `/me/card/[slug]`, `/o/[code]`, `/offline` |

### components/copy-button.tsx

| | |
|---|---|
| What it is | Button that copies `value` to the clipboard; text label by default, or a square icon button (`iconOnly`) whose accessible name stays `label`. *(written from the code)* |
| Kind | client component, 40 lines |
| Exports | `CopyButton` |
| Props | `CopyButton({ value, label = "Copy", className, iconOnly = false, }: { value: string label?: string className?: string /** Square icon button; `label` stays the accessible name. */ iconOnly?: boolean })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/qr`, `/dashboard/settings/billing`, `/super-admin/restaurants/[id]` |

### components/form-field.tsx

| | |
|---|---|
| What it is | Label + control + hint/error, wired for screen readers via ids. Phones: label 15px medium, hint 13px, error 14px destructive with an icon. *(code comment)* |
| Kind | server component, 50 lines |
| Exports | `FormField`, `describedBy` |
| Props | `FormField({ id, label, hint, hintClassName, error, className, children, }: { id: string label: ReactNode hint?: ReactNode /** E.g. `max-sm:sr-only`: the hint stays in aria-describedby but takes no room on phones. */ hintClassName?: string error?: string className?: stri …)` |
| Variants and sizes | – |
| States | props: error |
| Measured | not measured as a unit (see the page files) |
| Used by | 22 routes, including `/`, `/dashboard/loyalty`, `/dashboard/menu`, `/dashboard/profile`, `/dashboard/qr`, `/dashboard/settings/account`, `/dashboard/settings/billing`, `/dashboard/staff`, `/install`, `/me`, `/onboarding`, `/pricing` |

### components/honeypot.tsx

| | |
|---|---|
| What it is | Bot trap. Hidden from people and assistive tech; bots that fill every input reveal themselves. The name is deliberately meaningless: a field called "website" or "url" gets filled by browser autofill and password managers (they ignore autocomplete="off"), which silently flagged real people as bots. The data-* attributes opt out of 1Password, LastPass, Bitwarden and Dashlane. *(code comment)* |
| Kind | server component, 29 lines |
| Exports | `HONEYPOT_FIELD`, `Honeypot` |
| Props | `Honeypot()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/`, `/b/[slug]`, `/feedback/[restaurantSlug]`, `/install`, `/onboarding`, `/pricing`, `/privacy`, `/register`, `/terms` |

### components/image-upload.tsx

| | |
|---|---|
| What it is | Upload + Remove buttons for one image; the `label` is the accessible name prefix. *(code comment)* |
| Kind | client component, 224 lines |
| Exports | `useImageUpload`, `ImageUploadButtons`, `ImageUpload` |
| Props | `ImageUploadButtons({ upload, value, onRemove, label, disabled, }: { upload: ReturnType<typeof useImageUpload> value: string \| null onRemove: () => void label: string disabled?: boolean })`<br>`ImageUpload({ restaurantId, kind, signUrl, value, onChange, label, aspect = "square", disabled, }: { restaurantId?: string kind?: Kind signUrl?: string value: string \| null onChange: (url: string \| null) => void label: string aspect?: "square" \| "wide" disabled?: boolean  …)` |
| Variants and sizes | – |
| States | props: disabled |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/menu`, `/dashboard/profile`, `/super-admin/brand-page` |

### components/menu-hero.tsx

| | |
|---|---|
| What it is | One lime card, all of it one link to the menu: a time-of-day greeting line, "Explore the menu" with a real count line, and up to 3 dish photos plus a "+N" chip. `thumbs` = up to 3 small item photos (already sized, e.g. w_64,h_64). *(code comment)* |
| Kind | client component, 148 lines |
| Exports | `MenuHero` |
| Props | `MenuHero({ timezone, menuHref, thumbs = [], dishCount, categoryCount, className, }: { timezone: string menuHref: string thumbs?: string[] dishCount: number categoryCount: number /** Placement only (e.g. grid column on wide screens). */ className?: string })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/b/[slug]` |

### components/nav-marker.tsx

| | |
|---|---|
| What it is | Marks the document once the app has hydrated. Page-entry slides (`push-in`) only run after this, i.e. on in-app navigation — a fresh load (a guest scanning a QR code) paints the page in place immediately instead of sliding it in from off-screen. *(code comment)* |
| Kind | client component, 16 lines |
| Exports | `NavMarker` |
| Props | `NavMarker()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `(root) layout` |

### components/page-transition-key.ts

| | |
|---|---|
| What it is | sessionStorage key for the page transition. Plain module so server and client both get the string. *(code comment)* |
| Kind | module (.ts), 3 lines |
| Exports | `PT_KEY` |
| Props | – |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `(root) layout` |

### components/page-transition-root.tsx

| | |
|---|---|
| What it is | Server wrapper for the page transition. The inline script runs before paint on a full page load that followed a transition click (plain <a>), setting html[data-pt="load"] so the overlay starts covered and lifts. The client part reads the pathname, so it sits in Suspense; its fallback is the same overlay, so the full-load case works before hydration. *(code comment)* |
| Kind | server component, 22 lines |
| Exports | `PageTransition` |
| Props | `PageTransition()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `(root) layout` |

### components/page-transition.tsx

| | |
|---|---|
| What it is | Page change animation for the public site (owner 2026-12-10): on an internal link click a black layer rises from the bottom while Mooko's two lime rings trace, then it lifts off the new page. Works for both Next <Link> (client navigation: we wait for the pathname to change) and plain <a> (full load: a sessionStorage flag tells the inline script on the next page to start covered and lift). It never blocks or delays the navigation itself, ignores new-tab/modifier clicks, hash links on the same page, and is off under prefers-reduced-motion. *(code comment)* |
| Kind | client component, 173 lines |
| Exports | `PageTransitionClient`, `TransitionLayer` |
| Props | `PageTransitionClient()`<br>`TransitionLayer({ phase, }: { phase: "idle" \| "cover" \| "reveal"; })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `(root) layout` |

### components/route-error.tsx

| | |
|---|---|
| What it is | Friendly error state for route segments. "Try again" re-fetches the server data (router.refresh) and re-renders the segment (reset). Never shows stack traces; the digest lets support match the server log. *(code comment)* |
| Kind | client component, 66 lines |
| Exports | `RouteError` |
| Props | `RouteError({ error, reset, homeHref = "/", homeLabel = "Go to homepage", }: { error: Error & { digest?: string } reset: () => void homeHref?: string homeLabel?: string })` |
| Variants and sizes | – |
| States | props: error |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `(root) error`, `/dashboard error`, `/super-admin error` |

### components/scan-intro.tsx

| | |
|---|---|
| What it is | Render first on /b/[slug]. Marks the visit before paint so repeat visits never flash the intro. *(code comment)* |
| Kind | client component, 101 lines |
| Exports | `ScanIntroGate`, `ScanIntro` |
| Props | `ScanIntroGate()`<br>`ScanIntro({ name }: { name: string })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/b/[slug]` |

### components/turnstile.tsx

| | |
|---|---|
| What it is | Cloudflare Turnstile widget. Renders nothing unless NEXT_PUBLIC_TURNSTILE_SITE_KEY is set. Inside a <form> it adds a hidden "cf-turnstile-response" field automatically. *(code comment)* |
| Kind | client component, 57 lines |
| Exports | `Turnstile` |
| Props | `Turnstile({ className }: { className?: string })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/`, `/b/[slug]`, `/feedback/[restaurantSlug]`, `/install`, `/pricing`, `/privacy`, `/register`, `/terms` |

### components/zod-jitless.tsx

| | |
|---|---|
| What it is | Rendered once in the root layout so the setting runs before any client validation. *(code comment)* |
| Kind | client component, 13 lines |
| Exports | `ZodJitless` |
| Props | `ZodJitless()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/dashboard layout`, `/super-admin layout` |

## Feature components used on more than one route

33 files.

### features/analytics/components/line-chart.tsx

| | |
|---|---|
| What it is | Single-series daily line chart. The title (outside) names the series, so there is no legend box. Crosshair snaps to the nearest day; arrow keys move it when focused. *(code comment)* |
| Kind | client component, 165 lines |
| Exports | `LineChart` |
| Props | `LineChart({ points, label, unit }: { points: Point[]; label: string; unit: string })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/analytics`, `/super-admin`, `/super-admin/restaurants/[id]` |

### features/analytics/components/metric-glossary.tsx

| | |
|---|---|
| What it is | Every definition on the Analytics page, once, behind one expander (instead of an info button on each number). *(code comment)* |
| Kind | server component, 31 lines |
| Exports | `MetricGlossary` |
| Props | `MetricGlossary({ terms }: { terms: Term[] })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/analytics`, `/dashboard/loyalty` |

### features/analytics/components/rating-bars.tsx

| | |
|---|---|
| What it is | Horizontal bars for the 1–5 star distribution. Bars ≤ 24px, 4px rounded data-end, value at the tip. *(code comment)* |
| Kind | server component, 39 lines |
| Exports | `RatingBars` |
| Props | `RatingBars({ distribution }: { distribution: Record<1 \| 2 \| 3 \| 4 \| 5, number> })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/analytics`, `/super-admin/restaurants/[id]` |

### features/analytics/components/stat-tile.tsx

| | |
|---|---|
| What it is | Headline number + label. With `definition`, an info button shows it (Super Admin); the owner's Analytics page leaves it out and lists every definition once, in "What the numbers mean". *(code comment)* |
| Kind | server component, 133 lines |
| Exports | `StatTile` |
| Props | `StatTile({ label, value, definition, suffix, change, changeLabel = "vs previous period", icon: Icon, spark, highlight = false, }: { label: string value: number \| string \| null definition?: string suffix?: string /** Percent change vs a previous period; null = no baseli …)` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/analytics`, `/dashboard/loyalty`, `/super-admin`, `/super-admin/restaurants/[id]` |

### features/broadcasts/components/broadcast-composer.tsx

| | |
|---|---|
| What it is | Owner form to write a broadcast to a guest segment over the configured channels (web push, email), with a live count of who would get it, sent now or at a set time. *(written from the code)* |
| Kind | client component, 311 lines |
| Exports | `BroadcastComposer` |
| Props | `BroadcastComposer({ restaurantId, restaurantName, segments, counts, channels: configured, minLocal, maxLocal, }: { restaurantId: string restaurantName: string segments: BroadcastSegment[] counts: Record<string, SegmentCount> /** Channels the platform can send on (push keys / em …)` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/broadcasts`, `/dashboard/loyalty` |

### features/broadcasts/components/broadcast-history.tsx

| | |
|---|---|
| What it is | Owners' and managers' list of broadcasts with what happened to each (counts only). *(code comment)* |
| Kind | server component, 93 lines |
| Exports | `BroadcastHistory` |
| Props | `BroadcastHistory({ items, timeZone, canCancel, now, }: { items: BroadcastItem[] timeZone: string canCancel: boolean /** Request time: a scheduled broadcast whose time has come is already going out. */ now: Date })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/broadcasts`, `/dashboard/loyalty` |

### features/broadcasts/components/broadcasts-panel.tsx

| | |
|---|---|
| What it is | V2 broadcasts (M9): owners send a message to a segment of the guests who asked them for offers, by notification and email; managers see what was sent. Lives on Loyalty → Messages (UX audit Step 13), or on /dashboard/broadcasts while the loyalty engine is off. *(code comment)* |
| Kind | server component, 91 lines |
| Exports | `BroadcastsPanel` |
| Props | `BroadcastsPanel({ restaurant, wide = true, }: { restaurant: { id: string; name: string; timezone: string \| null } /** Composer and history side by side from lg (the standalone page); stacked on Loyalty. */ wide?: boolean })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/broadcasts`, `/dashboard/loyalty` |

### features/broadcasts/components/cancel-broadcast-button.tsx

| | |
|---|---|
| What it is | Full-width outline button that cancels a scheduled broadcast after a confirmation; toast "Cancelled." on success. *(written from the code)* |
| Kind | client component, 57 lines |
| Exports | `CancelBroadcastButton` |
| Props | `CancelBroadcastButton({ id, title }: { id: string; title: string })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/broadcasts`, `/dashboard/loyalty` |

### features/broadcasts/components/email-offers.tsx

| | |
|---|---|
| What it is | Offers by email from one restaurant (V2, M9). Off until the guest turns it on; every email has a one-tap unsubscribe link. Needs an email address on the guest's profile. *(code comment)* |
| Kind | client component, 62 lines |
| Exports | `EmailOffers` |
| Props | `EmailOffers({ restaurantId, restaurantName, hasEmail, on, }: { restaurantId: string restaurantName: string hasEmail: boolean on: boolean })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/me/card/[slug]`, `/orders/[id]` |

### features/engagement/components/tracker.tsx

| | |
|---|---|
| What it is | Records one anonymous view per page load and delegated clicks on elements marked `data-track="<event>"`. No cookies, no identifiers in the browser. *(code comment)* |
| Kind | client component, 40 lines |
| Exports | `Tracker` |
| Props | `Tracker({ restaurantId, view }: { restaurantId: string; view?: "profile_view" \| "menu_view" })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/b/[slug]`, `/b/[slug]/menu`, `/feedback/[restaurantSlug]`, `/o/[code]` |

### features/feedback/components/feedback-form.tsx

| | |
|---|---|
| What it is | The guest's private feedback form (rating, message, optional photo and contact). *(written from the code)* |
| Kind | client component, 490 lines |
| Exports | `FeedbackForm` |
| Props | `FeedbackForm({ restaurantId, restaurantSlug, restaurantName, googleReviewUrl, headingLevel = "h1", onDone, }: { restaurantId: string restaurantSlug: string restaurantName: string /** Shown to every guest, before and after sending, whatever their rating (no review gating).  …)` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/b/[slug]`, `/feedback/[restaurantSlug]` |

### features/loyalty/components/card-scanner.tsx

| | |
|---|---|
| What it is | Reads a guest's card: scan its QR with the device camera, or type the 6-character code printed under it. Calls `onCode` with a valid code only. Nothing is stored; the camera stops as soon as a code is read or the scanner closes. *(code comment)* |
| Kind | client component, 187 lines |
| Exports | `CardScanner` |
| Props | `CardScanner({ onCode, busy }: { onCode: (code: string) => void; busy: boolean })` |
| Variants and sizes | – |
| States | props: busy |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/loyalty/scan`, `/staff` |

### features/loyalty/components/counter-loyalty.tsx

| | |
|---|---|
| What it is | The counter's loyalty panel: read a card, add the visit's stamp, hand over rewards. On /staff the device's branch applies (`branches` omitted); on the dashboard an owner or manager picks the branch first. *(code comment)* |
| Kind | client component, 225 lines |
| Exports | `CounterLoyalty` |
| Props | `CounterLoyalty({ branches }: { branches?: Branch[] })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/loyalty/scan`, `/staff` |

### features/loyalty/components/stamp-dots.tsx

| | |
|---|---|
| What it is | A row of stamp circles: filled lime for collected stamps. Screen readers get the count once. *(code comment)* |
| Kind | server component, 23 lines |
| Exports | `StampDots` |
| Props | `StampDots({ stamps, total, className }: { stamps: number; total: number; className?: string })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/loyalty`, `/dashboard/loyalty/scan`, `/me/card/[slug]`, `/staff` |

### features/menu/components/availability-board.tsx

| | |
|---|---|
| What it is | Staff view of the menu: mark items available / sold out. Nothing else is editable (enforced server-side by set_menu_item_availability). `counter`: the V2 counter screen (/staff), where a PIN session is checked instead of a dashboard membership. *(code comment)* |
| Kind | client component, 177 lines |
| Exports | `AvailabilityBoard` |
| Props | `AvailabilityBoard(props: { categories: BoardCategory[] } & ({ restaurantId: string; counter?: false } \| { counter: true }),)` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/menu`, `/staff` |

### features/menu/components/category-bar-sync.ts

| | |
|---|---|
| What it is | category-bar-sync.ts — framework-free controller for a sticky, horizontally scrolling category chip bar (MOOKo dashboard, phones). It does five things: 1. Scroll-spy: the chip for the section under the sticky bar becomes active. 2. Follow: the active chip is centred in the free part of the bar (the area left of the pinned "+ Category" pill), unless the person is dragging the bar themselves. 3. Tap *(code comment)* |
| Kind | module (.ts), 250 lines |
| Exports | `createCategoryBarSync` |
| Props | – |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/b/[slug]`, `/b/[slug]/menu`, `/o/[code]` |

### features/menu/components/category-chip-bar.tsx

| | |
|---|---|
| What it is | Not a component: the `useCategoryBarSync` hook that connects the guest menu's sticky category chip row to the framework-free controller in `category-bar-sync.ts`. *(written from the code)* |
| Kind | client component, 48 lines |
| Exports | `useCategoryBarSync` |
| Props | – |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/b/[slug]`, `/b/[slug]/menu`, `/o/[code]` |

### features/menu/components/public/item-sheet.tsx

| | |
|---|---|
| What it is | Menu item details: photo, name, price, description, availability. Phones: grab handle and swipe down to close (useSheetSwipe); only the inner area scrolls, so the handle stays put. `action` (V2 table orders) adds a pinned footer, e.g. the option picker and "Add". *(code comment)* |
| Kind | client component, 211 lines |
| Exports | `ItemSheet` |
| Props | `ItemSheet({ item, onOpenChange, showDiscountTag = true, action, }: { item: MenuItem \| null onOpenChange: (open: boolean) => void /** False when the menu shows its single "N% off every item" banner. */ showDiscountTag?: boolean action?: (item: MenuItem, close: () => void …)` |
| Variants and sizes | – |
| States | props: open |
| Measured | not measured as a unit (see the page files) |
| Used by | `/b/[slug]`, `/b/[slug]/menu`, `/o/[code]` |

### features/menu/components/public/menu-browser.tsx

| | |
|---|---|
| What it is | The guest menu: header, sticky category chips, search, sections and item rows; also exports `SoldOut` and `Price` (price as text with a small muted currency code, struck regular price after it). *(written from the code)* |
| Kind | client component, 792 lines |
| Exports | `MenuBrowser`, `SoldOut`, `Price` |
| Props | `MenuBrowser({ categories, restaurantName, restaurantSlug, itemAction, orderCounts, notice, }: { categories: MenuCategory[] restaurantName: string restaurantSlug: string /** V2 table orders: the item sheet's footer (option picker and "Add"). */ itemAction?: (item: MenuItem …)`<br>`SoldOut({ className }: { className?: string })`<br>`Price({ item, tag }: { item: MenuItem; tag: boolean })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/b/[slug]`, `/b/[slug]/menu`, `/o/[code]` |

### features/menu/components/tag-pills.tsx

| | |
|---|---|
| What it is | Small pills for an item's tags (menu cards, item sheet, editor rows). *(code comment)* |
| Kind | server component, 53 lines |
| Exports | `TagPills`, `ChiliIcon` |
| Props | `TagPills({ tags, long = false, className }: { tags: MenuTag[]; long?: boolean; className?: string })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/b/[slug]`, `/b/[slug]/menu`, `/dashboard/menu`, `/o/[code]` |

### features/notifications/components/push-opt-in.tsx

| | |
|---|---|
| What it is | Web push opt-in on a guest's card (V2, M6). Stamps and rewards need only the browser's permission; offers and reminders from this restaurant are a separate, unticked choice. iPhone: push works only from the Home Screen app (iOS 16.4+), so we say how to add it. *(code comment)* |
| Kind | client component, 177 lines |
| Exports | `PushOptIn` |
| Props | `PushOptIn({ restaurantId, restaurantName, publicKey, hasDevice, offers, }: { restaurantId: string restaurantName: string publicKey: string hasDevice: boolean offers: boolean })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/me/card/[slug]`, `/orders/[id]` |

### features/orders/components/browser-store.ts

> Moved to `src/lib/browser-store.ts` on 2026-12-30 (guest menu favourites use it too).

| | |
|---|---|
| What it is | A string kept in this tab's sessionStorage or this browser's localStorage, read with useSyncExternalStore: the server and the first client render see `fallback`, then the stored value. Writes notify every hook using the same key (and other tabs, for localStorage). *(code comment)* |
| Kind | module (.ts), 57 lines |
| Exports | `useStoredString` |
| Props | – |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/orders`, `/o/[code]`, `/staff` |

### features/orders/components/order-board.tsx

| | |
|---|---|
| What it is | Live orders for one branch (V2, M8): New / Preparing / Served, checked every 5 seconds, a chime on a new order, New orders waiting over 2 minutes highlighted. Owners and managers can void today's paid orders. *(code comment)* |
| Kind | client component, 392 lines |
| Exports | `OrderBoard` |
| Props | `OrderBoard({ restaurantId, branchId, initial, actions, }: { restaurantId: string /** null on the counter: the PIN session's device decides the branch. */ branchId: string \| null initial: LiveBoard /** Page buttons shown in the board's toolbar, next to the sound switch (o …)` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/orders`, `/staff` |

### features/public-page/components/open-status.tsx

| | |
|---|---|
| What it is | Status pill on the dark cover of the guest page: "● Open until 10 PM" (green dot that pings) or "● Closed · Opens 9 AM" (grey dot, still). Client-only; nothing until the time is known or when no hours are set. It sits in an absolutely placed row, so appearing moves nothing. *(code comment)* |
| Kind | client component, 82 lines |
| Exports | `CoverStatusPill`, `TodayHours`, `HoursList` |
| Props | `CoverStatusPill({ hours, timeZone }: { hours: OpeningHours; timeZone: string })`<br>`TodayHours({ hours, timeZone }: { hours: OpeningHours; timeZone: string })`<br>`HoursList({ hours, timeZone }: { hours: OpeningHours; timeZone: string })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/b/[slug]`, `/super-admin/restaurants/[id]` |

### features/public-page/components/social-icon.tsx

| | |
|---|---|
| What it is | Simple monochrome glyphs (currentColor). Decorative: links carry text labels. *(code comment)* |
| Kind | server component, 63 lines |
| Exports | `SocialIcon` |
| Props | `SocialIcon({ platform, className = "size-5", size, }: { platform: SocialPlatform className?: string /** Explicit width/height attributes, so the glyph keeps its size even without the class. */ size?: number })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/`, `/b/[slug]`, `/b/mooko`, `/install`, `/pricing`, `/privacy`, `/terms` |

### features/subscriptions/components/plan-limit-notice.tsx

| | |
|---|---|
| What it is | Upgrade prompt at 80% (near) and 100% (full) of a plan limit. Renders nothing below 80% or when unlimited. Only creating new items is ever blocked; this says so plainly. *(code comment)* |
| Kind | server component, 84 lines |
| Exports | `PlanLimitNotice` |
| Props | `PlanLimitNotice({ kind, usage, canUpgrade, className, }: { kind: LimitKind usage: Usage \| undefined /** Owners can open billing; others are told to ask the owner. */ canUpgrade: boolean className?: string })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/dashboard/menu`, `/dashboard/profile`, `/dashboard/qr`, `/dashboard/staff` |

### features/super-admin/components/admin-nav.tsx

| | |
|---|---|
| What it is | Super Admin navigation: `AdminNav` (full sidebar, ≥ 1024 px), `AdminRail` and `AdminDrawer` (narrower widths). *(written from the code)* |
| Kind | client component, 192 lines |
| Exports | `AdminNav`, `AdminRail`, `AdminDrawer` |
| Props | `AdminNav({ flags }: { flags: AdminNavFlags })`<br>`AdminRail({ flags }: { flags: AdminNavFlags })`<br>`AdminDrawer({ flags, header, footer }: { flags: AdminNavFlags; header?: ReactNode; footer?: ReactNode })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/super-admin layout` |

### features/super-admin/components/audit-table.tsx

| | |
|---|---|
| What it is | Read-only audit trail as a feed (works at 320px without sideways scrolling). `grouped` adds day headings; otherwise each entry shows its date. Values render as text, never HTML. *(code comment)* |
| Kind | server component, 171 lines |
| Exports | `AuditTable` |
| Props | `AuditTable({ rows, showRestaurant = true, grouped = false, }: { rows: AuditRow[] showRestaurant?: boolean grouped?: boolean })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/super-admin`, `/super-admin/audit-logs`, `/super-admin/restaurants/[id]` |

### features/super-admin/components/catalog-editors.tsx

| | |
|---|---|
| What it is | All categories, in the order owners see them in the category picker. Position is shown as #1, #2… and changed with up/down buttons (sort_order is stored as 10, 20, 30… internally). *(code comment)* |
| Kind | client component, 390 lines |
| Exports | `CategoryList`, `CategoryListItem`, `CategoryRow`, `PlanCard` |
| Props | `CategoryList({ categories }: { categories: (Category & { id: string })[] })`<br>`CategoryListItem({ category, position, canUp, canDown, busy, onMove, }: { category: Category & { id: string } position: number canUp: boolean canDown: boolean busy: boolean onMove: (dir: -1 \| 1) => void })`<br>`CategoryRow({ category, onSaved }: { category: Category; onSaved?: () => void })`<br>`PlanCard({ plan, v2Keys = [] }: { plan: Plan; v2Keys?: V2PlanLimitKey[] })` |
| Variants and sizes | – |
| States | props: busy |
| Measured | not measured as a unit (see the page files) |
| Used by | `/super-admin/categories`, `/super-admin/plans` |

### features/super-admin/components/mfa-gate.tsx

| | |
|---|---|
| What it is | Super Admin second factor (TOTP). Enrols an authenticator on first use, then verifies a code to raise the session to AAL2. The database checks AAL2 too. *(code comment)* |
| Kind | client component, 140 lines |
| Exports | `MfaGate` |
| Props | `MfaGate()` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | through layouts: `/super-admin layout` |

### features/super-admin/components/section-header.tsx

| | |
|---|---|
| What it is | A Super Admin section's heading and its tabs (UX audit Step 15): the H1 names the section, the description is the open tab's (or the section's). Callers are behind the admin gate. *(code comment)* |
| Kind | server component, 30 lines |
| Exports | `AdminSectionHeader` |
| Props | `AdminSectionHeader({ section, description = ADMIN_SECTIONS[section].description, actions, }: { section: AdminSectionKey description?: ReactNode actions?: ReactNode })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/super-admin`, `/super-admin/audit-logs`, `/super-admin/brand-page`, `/super-admin/categories`, `/super-admin/events`, `/super-admin/inbox`, `/super-admin/payment-settings`, `/super-admin/payments`, `/super-admin/plans`, `/super-admin/subscriptions`, `/super-admin/users` |

### features/super-admin/components/section-tabs.tsx

| | |
|---|---|
| What it is | The pages of one Super Admin section as tabs (links: each tab is its own address). `v2Events` shows Event deliveries; `counts` adds a number after a tab's label (new inbox messages). *(code comment)* |
| Kind | client component, 52 lines |
| Exports | `AdminSectionTabs` |
| Props | `AdminSectionTabs({ section, v2Events = false, counts = {}, }: { section: AdminSectionKey v2Events?: boolean counts?: Record<string, number> })` |
| Variants and sizes | – |
| States | none in props |
| Measured | not measured as a unit (see the page files) |
| Used by | `/super-admin`, `/super-admin/audit-logs`, `/super-admin/brand-page`, `/super-admin/categories`, `/super-admin/events`, `/super-admin/inbox`, `/super-admin/payment-settings`, `/super-admin/payments`, `/super-admin/plans`, `/super-admin/subscriptions`, `/super-admin/users` |

### features/super-admin/components/status-actions.tsx

| | |
|---|---|
| What it is | Super Admin menu ("…" button) with the allowed status changes for a restaurant (for example Approve, Archive), destructive ones marked; result as a toast. *(written from the code)* |
| Kind | client component, 77 lines |
| Exports | `StatusActions` |
| Props | `StatusActions({ restaurantId, name, status, className, }: { restaurantId: string name: string status: Status /** Trigger styling override, e.g. for dark headers. */ className?: string })` |
| Variants and sizes | – |
| States | props: status |
| Measured | not measured as a unit (see the page files) |
| Used by | `/super-admin/restaurants`, `/super-admin/restaurants/[id]` |

## Known issues

- **`switch` under 44 px on desktop.** At 1440 px the switch is 32 × 18 px; on phones it is 40–51 ×
  24–31 px. Its tap area on phones comes from `hit-target` where the caller adds it (Step 0 UX
  scoreboard: 44 × 44 hit area on the dashboard Menu). Desktop has no such rule.
- **Badge text 12 px on desktop.** `badge` renders 12 px / 500 at 1440 px (13 px on phones), at the
  floor of the "nothing under 12px" rule.
- **shadcn `dark:` classes.** `badge`, `button`, `checkbox`, `dropdown-menu`, `input`, `select`,
  `switch` and `textarea` carry `dark:` classes that switch on with the system dark mode
  (`01-design-system.md`, Dark mode).
- **Non-components in component folders.** `nav-config.ts`, `nav-badges.ts`, `top-bar-status.ts`,
  `sample.ts`, `install-store.ts`, `page-transition-key.ts`, `category-bar-sync.ts` and
  `browser-store.ts` are data or logic modules kept beside the components.
