import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"
import {
  ArrowUpRightIcon,
  BarChart3Icon,
  CameraIcon,
  EyeOffIcon,
  LinkIcon,
  MapPinIcon,
  MessageCircleIcon,
  NfcIcon,
  PlusIcon,
  PrinterIcon,
  QrCodeIcon,
  ScanLineIcon,
} from "lucide-react"
import { cn } from "cn"
import { EmptyState, ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { CopyButton } from "@/components/copy-button"
import { Button } from "@/components/ui/button"
import { appUrl } from "@/config/env"
import { AccessPointCard } from "@/features/access-points/components/access-point-card"
import { CreateAccessPointDialog } from "@/features/access-points/components/create-dialog"
import { NfcGuide } from "@/features/access-points/components/nfc-guide"
import { ShareLinkButton } from "@/features/access-points/components/share-link-button"
import { getAccessPoints, getWeeklyScans } from "@/features/access-points/queries"
import { TablesSection } from "@/features/orders/components/tables-section"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { isOrdersEnabled } from "@/lib/engines/order"
import { PlanLimitNotice } from "@/features/subscriptions/components/plan-limit-notice"
import { getPlanUsage } from "@/features/subscriptions/queries"
import { QrSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "QR & NFC" }

export default function QrPage() {
  return (
    <Suspense fallback={<QrSkeleton />}>
      <QrContent />
    </Suspense>
  )
}

async function QrContent() {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  const { restaurant } = access.active
  // The membership row carries the time zone, so weekly scans load alongside the codes.
  const [points, weekly, usage] = await Promise.all([
    getAccessPoints(restaurant.id, restaurant.slug),
    getWeeklyScans(restaurant.id, restaurant.timezone),
    getPlanUsage(restaurant.id),
  ])
  // The RPC returns the top 20 codes; past that, a missing code means "not in the top 20", not zero.
  const weekKnown = (id: string) => weekly.has(id) || weekly.size < 20
  const weekTotal = [...weekly.values()].reduce((a, b) => a + b, 0)
  const ranked = points
    .filter((p) => weekly.has(p.id))
    .map((p) => ({ ...p, week: weekly.get(p.id)! }))
    .sort((a, b) => b.week - a.week)
    .slice(0, 5)
  const topWeek = ranked[0]?.week ?? 0
  const profileUrl = `${appUrl}/b/${restaurant.slug}`
  const live = restaurant.status === "active" && restaurant.isPublished

  return (
    <>
      <PageHeader
        title="QR & NFC"
        description="Print QR codes for tables and counters, or write the link to NFC tags."
        actionsClassName="max-sm:[&>*]:h-12 max-sm:[&>*]:flex-1 max-sm:[&>*]:text-sm"
        actions={
          points.length ? (
            <>
              {points.some((p) => p.kind === "qr" && p.isActive) ? (
                <Button asChild variant="outline" className="h-11 bg-white">
                  <Link href="/dashboard/qr/print">
                    <PrinterIcon aria-hidden /> Print cards
                  </Link>
                </Button>
              ) : null}
              <CreateAccessPointDialog restaurantId={restaurant.id} />
            </>
          ) : null
        }
      />

      <div className="space-y-6">
        {!live ? (
          <p className="flex items-start gap-2.5 rounded-2xl bg-white p-4 text-sm text-muted-foreground border">
            <EyeOffIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              Your page isn&apos;t live yet, so scans will show &ldquo;code not active&rdquo; until Mooko approves your restaurant
              and you publish it.
            </span>
          </p>
        ) : null}

        <div className="rise grid gap-4 lg:grid-cols-5 [--i:1]">
          {/* Restaurant link: the one link to share everywhere */}
          <section className="relative isolate overflow-hidden rounded-2xl bg-brand-black p-5 text-white sm:p-6 lg:col-span-3">
            {/* Greens: a lime glow, a deep-green wash and a faint grid */}
            <span
              aria-hidden
              className="pointer-events-none absolute -right-20 -bottom-28 -z-10 size-72 rounded-full bg-brand-lime/30 blur-3xl"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(135deg,transparent_40%,rgb(46_74_20/0.55))]"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(rgb(199_243_107/0.06)_1px,transparent_1px),linear-gradient(90deg,rgb(199_243_107/0.06)_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:linear-gradient(to_left,black,transparent_70%)]"
            />
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-lime px-2.5 py-1 text-xs font-bold text-brand-black">
                <LinkIcon className="size-3.5" aria-hidden /> Your restaurant link
              </span>
              {live ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-lime">
                  <span aria-hidden className="size-1.5 rounded-full bg-brand-lime shadow-[0_0_0_3px_rgb(199_243_107/0.25)]" />{" "}
                  Live
                </span>
              ) : (
                <span className="text-xs font-semibold text-white/50">Not live yet</span>
              )}
            </div>
            <h2 className="mt-4 font-heading text-2xl font-extrabold tracking-tight text-balance">
              One link for <span className="text-brand-lime">everywhere</span> you post.
            </h2>
            <ul
              className="no-scrollbar mt-3 flex flex-wrap gap-1.5 text-xs max-sm:-mx-5 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-5 max-sm:py-px"
              aria-label="Good places to share it"
            >
              {(
                [
                  [CameraIcon, "Instagram bio"],
                  [MessageCircleIcon, "WhatsApp"],
                  [MapPinIcon, "Google Business Profile"],
                ] as const
              ).map(([Icon, s]) => (
                <li
                  key={s}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-lime/10 px-2.5 py-1 whitespace-nowrap text-brand-lime/90 ring-1 ring-brand-lime/20 max-sm:text-[13px]"
                >
                  <Icon className="size-3.5" aria-hidden /> {s}
                </li>
              ))}
            </ul>
            <div className="mt-5 flex min-w-0 flex-wrap gap-2 rounded-2xl bg-white/[0.06] p-1.5 ring-1 ring-brand-lime/15">
              <code className="flex min-h-11 min-w-0 flex-1 basis-48 items-center truncate px-2.5 font-mono text-sm text-white">
                {profileUrl}
              </code>
              <div className="flex gap-2 max-sm:w-full">
                <CopyButton
                  value={profileUrl}
                  className="h-11 bg-brand-lime text-brand-black hover:bg-brand-lime/90 max-sm:flex-1 max-sm:text-sm"
                />
                <ShareLinkButton url={profileUrl} title={restaurant.name} />
                {live ? (
                  <Button
                    asChild
                    variant="ghost"
                    size="icon-lg"
                    className="size-11 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                  >
                    <Link href={`/b/${restaurant.slug}`} target="_blank" rel="noopener" aria-label="Open your page in a new tab">
                      <ArrowUpRightIcon aria-hidden />
                    </Link>
                  </Button>
                ) : null}
              </div>
            </div>
          </section>

          {/* Weekly scans per code */}
          <section className="flex flex-col rounded-2xl bg-white p-5 border max-sm:p-4 sm:p-6 lg:col-span-2">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-heading font-bold max-sm:text-[1.0625rem] max-sm:leading-snug">
                  <BarChart3Icon className="size-4" aria-hidden /> Scans this week
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground max-sm:hidden">Which spots guests actually use</p>
              </div>
              <p className="text-right">
                <span className="block font-heading text-3xl leading-none font-extrabold tabular-nums">
                  {weekTotal.toLocaleString("en-PK")}
                </span>
                <span className="text-xs text-muted-foreground">last 7 days</span>
              </p>
            </div>
            {ranked.length ? (
              <ol className="mt-3 space-y-2.5 sm:mt-4">
                {ranked.map((ap, i) => (
                  <li key={ap.id} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-3">
                    <span
                      className={cn(
                        "grid size-6 place-items-center rounded-full text-xs font-bold",
                        i === 0 ? "bg-brand-lime text-brand-black" : "bg-muted text-muted-foreground",
                      )}
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-sm font-semibold">
                        {ap.kind === "nfc" ? (
                          <NfcIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                        ) : (
                          <QrCodeIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                        )}
                        <span className="min-w-0 break-words">{ap.label}</span>
                      </span>
                      <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted">
                        <span
                          className={cn("block h-full rounded-full", i === 0 ? "bg-brand-lime-strong" : "bg-brand-black/25")}
                          style={{ width: `${topWeek ? Math.max(4, Math.round((ap.week / topWeek) * 100)) : 0}%` }}
                        />
                      </span>
                    </span>
                    <span className="text-sm font-bold tabular-nums">{ap.week.toLocaleString("en-PK")}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="mt-4 flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center">
                <ScanLineIcon className="size-6 text-muted-foreground" aria-hidden />
                <p className="text-sm text-muted-foreground">
                  No scans yet this week. Your busiest tables and counters will rank here.
                </p>
              </div>
            )}
          </section>
        </div>

        {points.length === 0 ? (
          <EmptyState
            icon={<QrCodeIcon className="size-5" aria-hidden />}
            title="Create your first QR code"
            body="Each code gets its own short link, so you can see scans per table or counter, and replace a lost sticker without reprinting the rest."
            action={<CreateAccessPointDialog restaurantId={restaurant.id} triggerLabel="Create QR code" />}
          />
        ) : (
          <section className="rise [--i:2]" aria-labelledby="codes-heading">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2 id="codes-heading" className="font-heading text-lg font-bold max-sm:text-xl">
                Your codes <span className="text-sm font-medium text-muted-foreground">· {points.length}</span>
              </h2>
              <p className="text-xs text-muted-foreground">One per table, counter or door</p>
            </div>
            <PlanLimitNotice
              kind="access_points"
              usage={usage?.access_points}
              canUpgrade={access.active.role === "owner"}
              className="mb-4"
            />
            <ul aria-label="Your codes" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 [&>li]:min-w-0">
              {points.map((ap) => (
                <li key={ap.id}>
                  <AccessPointCard
                    restaurantId={restaurant.id}
                    ap={ap}
                    weekScans={weekKnown(ap.id) ? (weekly.get(ap.id) ?? 0) : null}
                  />
                </li>
              ))}
              <li className="min-h-48 max-sm:min-h-0">
                <CreateAccessPointDialog
                  restaurantId={restaurant.id}
                  defaultLabel={`Table ${points.length + 1}`}
                  trigger={
                    <button
                      type="button"
                      className="flex size-full min-h-48 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-black/10 p-6 text-center transition-colors hover:border-brand-black/30 hover:bg-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none max-sm:grid max-sm:min-h-0 max-sm:grid-cols-[auto_minmax(0,1fr)] max-sm:justify-items-start max-sm:gap-x-3 max-sm:gap-y-0 max-sm:p-4 max-sm:text-left"
                    >
                      <span className="grid size-11 place-items-center rounded-full bg-brand-lime max-sm:row-span-2">
                        <PlusIcon className="size-5" aria-hidden />
                      </span>
                      <span className="font-heading font-bold max-sm:text-[1.0625rem] max-sm:leading-snug max-sm:font-semibold">
                        Add another code
                      </span>
                      <span className="max-w-52 text-xs text-muted-foreground max-sm:max-w-none max-sm:text-[13px]">
                        A new table, the counter or the front door. Each one tracks its own scans.
                      </span>
                    </button>
                  }
                />
              </li>
            </ul>
          </section>
        )}

        {/* V2 table orders: the tables' own tags (UX audit Step 14, from Orders → Tables). */}
        {isOrdersEnabled() ? <TablesSection restaurantId={restaurant.id} /> : null}

        {/* How to write an NFC tag (collapsible on phones) */}
        <NfcGuide />
      </div>
    </>
  )
}
