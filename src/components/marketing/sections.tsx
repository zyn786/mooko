import Link from "next/link"
import { Suspense } from "react"
import type { ReactNode } from "react"
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BadgeCheckIcon,
  BarChart3Icon,
  BellIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  CopyIcon,
  GamepadIcon,
  Globe2Icon,
  HeartHandshakeIcon,
  MailIcon,
  MapPinIcon,
  MessageCircleIcon,
  MessageSquareHeartIcon,
  NavigationIcon,
  NfcIcon,
  PhoneIcon,
  QrCodeIcon,
  ReceiptTextIcon,
  SearchIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  StarIcon,
  StoreIcon,
  UsersIcon,
  UtensilsIcon,
  WifiIcon,
  LockIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP_DISPLAY, SUPPORT_WHATSAPP_URL } from "@/config/site"
import { ContactForm } from "@/features/marketing/contact-form"
import { getPublicPlans, type PublicPlan } from "@/features/marketing/queries"
import { formatMoney } from "@/lib/money"
import { QrSvgMini, Section } from "./blocks"

/* One-page site: every section has an id the header links to (/#features …). */

function IconBadge({ icon: Icon, dark = true }: { icon: LucideIcon; dark?: boolean }) {
  return (
    <span
      className={cn(
        "grid size-11 place-items-center rounded-2xl",
        dark ? "bg-brand-black text-brand-lime" : "bg-brand-lime text-brand-black",
      )}
    >
      <Icon className="size-5" aria-hidden />
    </span>
  )
}

/* ---------------- Features ---------------- */

type ShowcaseVisual = "wifi" | "location" | "hours" | "feedback" | "game" | "qr" | "nfc" | "analytics" | "team"

type ShowcaseFeature = { icon: LucideIcon; title: string; body: string; visual: ShowcaseVisual; span?: string; wide?: boolean }

const GUEST_FEATURES: ShowcaseFeature[] = [
  {
    icon: WifiIcon,
    title: "Instant Wi-Fi access",
    body: "Guests connect without asking staff. Network name and a one-tap copy of the password, right on your page.",
    visual: "wifi",
    span: "lg:col-span-7",
  },
  {
    icon: MapPinIcon,
    title: "Location & contact",
    body: "Directions, a call or a WhatsApp chat, one tap from your page.",
    visual: "location",
    span: "lg:col-span-5",
  },
  {
    icon: ClockIcon,
    title: "Opening hours",
    body: "Today's hours and a live open or closed status, in your restaurant's time zone.",
    visual: "hours",
    span: "lg:col-span-4",
  },
  {
    icon: MessageSquareHeartIcon,
    title: "Private guest feedback",
    body: "Ratings for food, service and atmosphere, sent only to your team, not posted publicly.",
    visual: "feedback",
    span: "lg:col-span-4",
  },
  {
    icon: GamepadIcon,
    title: "Something fun while they wait",
    body: "An optional mini-game guests can play while their order is on its way.",
    visual: "game",
    span: "lg:col-span-4",
  },
]

const OWNER_FEATURES: ShowcaseFeature[] = [
  {
    icon: QrCodeIcon,
    title: "QR codes for every table",
    body: "A unique code for each table, counter or entrance, so you can see which spots guests actually scan.",
    visual: "qr",
  },
  {
    icon: NfcIcon,
    title: "NFC tap-to-connect",
    body: "Put your Mooko link on any standard NFC tag. Guests tap their phone instead of scanning.",
    visual: "nfc",
  },
  {
    icon: BarChart3Icon,
    title: "Meaningful analytics",
    body: "Visits, QR scans, menu views and ratings, without tracking guests personally.",
    visual: "analytics",
  },
  {
    icon: UsersIcon,
    title: "Teams & multiple branches",
    body: "Owners, managers and staff each get the right access, across every branch.",
    visual: "team",
  },
]

/* Small presentational mockups (aria-hidden): isolated UI fragments, not real app screens. */

function VisualFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div aria-hidden className={cn("rounded-2xl bg-background p-3 ring-1 ring-black/5", className)}>
      {children}
    </div>
  )
}

function MenuItemRow({
  emoji,
  name,
  price,
  soldOut = false,
}: {
  emoji: string
  name: string
  price?: string
  soldOut?: boolean
}) {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-white p-1.5 pr-2.5 ring-1 ring-black/5">
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#F3F8E4] text-sm">{emoji}</span>
      <span className={cn("min-w-0 flex-1 truncate text-[0.6875rem] font-semibold text-foreground", soldOut && "line-through")}>
        {name}
      </span>
      {soldOut ? (
        <span className="rounded-full bg-brand-lime px-1.5 py-0.5 text-[0.5625rem] font-bold">Sold out</span>
      ) : (
        <span className="text-[0.6875rem] font-bold tabular-nums">PKR {price}</span>
      )}
    </div>
  )
}

function ShowcaseVisual({ kind }: { kind: ShowcaseVisual }) {
  switch (kind) {
    case "wifi":
      return (
        <VisualFrame className="relative w-full p-4">
          {/* One moment in time: the guest just tapped copy. */}
          <span className="absolute -top-3 right-4 inline-flex items-center gap-1 rounded-full bg-brand-black px-2.5 py-1 text-[0.6875rem] font-semibold text-white shadow-lg shadow-black/10">
            <CheckIcon className="size-3 text-brand-lime" /> Password copied
          </span>
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-black text-brand-lime">
              <WifiIcon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.625rem] font-semibold tracking-wide text-muted-foreground uppercase">
                Guest Wi-Fi
              </span>
              <span className="block truncate text-sm font-bold">ChaiCourtyard-Guest</span>
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 text-[0.625rem] font-semibold text-muted-foreground ring-1 ring-black/5">
              WPA2
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 ring-1 ring-black/5">
            <LockIcon className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="flex-1 font-mono text-xs tracking-[0.2em] text-foreground/80">••••••••••</span>
            <span className="text-[0.6875rem] font-semibold text-muted-foreground">Show</span>
          </div>
          <span className="mt-2 flex h-10 items-center justify-center gap-1.5 rounded-full bg-brand-black text-xs font-semibold text-white">
            <CopyIcon className="size-3.5" /> Copy password
          </span>
        </VisualFrame>
      )
    case "location":
      return (
        <div aria-hidden className="relative w-full overflow-hidden rounded-2xl bg-white ring-1 ring-black/5">
          {/* Stylised street map with a route to the pin. */}
          <div className="relative h-28 bg-[#EEF2E6]">
            <svg viewBox="0 0 320 112" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
              <g stroke="#fff" strokeLinecap="round" fill="none">
                <path d="M-10 78 L330 58" strokeWidth="12" />
                <path d="M70 -10 L104 122" strokeWidth="9" />
                <path d="M214 -10 L196 122" strokeWidth="9" />
                <path d="M-10 22 L330 34" strokeWidth="6" />
              </g>
              <path
                d="M30 86 L94 76 L104 72 L200 60 L205 46"
                stroke="#111"
                strokeWidth="3"
                strokeDasharray="1 6"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="30" cy="86" r="5" fill="#111" stroke="#fff" strokeWidth="2.5" />
            </svg>
            <span className="absolute top-[18%] left-[62%] grid size-9 -translate-x-1/2 place-items-center rounded-full bg-brand-black text-brand-lime shadow-[0_0_0_6px_rgb(199_243_107/0.55)]">
              <MapPinIcon className="size-4" />
            </span>
          </div>
          <div className="p-3">
            <p className="text-xs font-bold">Chai Courtyard</p>
            <p className="text-[0.6875rem] text-muted-foreground">MM Alam Road, Gulberg · 1.2 km</p>
            <div className="mt-2.5 grid grid-cols-3 gap-1.5">
              {[
                [NavigationIcon, "Directions"],
                [PhoneIcon, "Call"],
                [MessageCircleIcon, "WhatsApp"],
              ].map(([Icon, label], i) => {
                const I = Icon as LucideIcon
                return (
                  <span
                    key={label as string}
                    className={cn(
                      "flex h-9 items-center justify-center gap-1 rounded-full text-[0.6875rem] font-semibold",
                      i === 0 ? "bg-brand-black text-white" : "bg-background ring-1 ring-black/5",
                    )}
                  >
                    <I className="size-3.5" /> {label as string}
                  </span>
                )
              })}
            </div>
          </div>
        </div>
      )
    case "hours":
      return (
        <VisualFrame className="w-full p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-lime px-2.5 py-1 text-[0.6875rem] font-bold">
              <span className="size-1.5 rounded-full bg-brand-black" /> Open now
            </span>
            <span className="text-[0.6875rem] font-medium text-muted-foreground">Closes 11 PM</span>
          </div>
          <dl className="mt-3 space-y-1">
            {[
              ["Mon – Thu", "9 AM – 11 PM", false],
              ["Friday", "9 AM – 12 AM", true],
              ["Sat – Sun", "10 AM – 12 AM", false],
            ].map(([d, h, today]) => (
              <div
                key={d as string}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3 py-2",
                  today ? "bg-white font-bold ring-1 ring-black/10" : "text-muted-foreground",
                )}
              >
                <dt className="text-[0.6875rem] font-semibold">
                  {d as string}
                  {today ? <span className="ml-1.5 font-medium text-muted-foreground">· today</span> : null}
                </dt>
                <dd className="text-[0.6875rem] tabular-nums">{h as string}</dd>
              </div>
            ))}
          </dl>
        </VisualFrame>
      )
    case "feedback":
      return (
        <div aria-hidden className="w-full rounded-2xl bg-white p-4 ring-1 ring-black/5">
          <dl className="space-y-1.5">
            {[
              ["Food", 5],
              ["Service", 4],
              ["Atmosphere", 5],
            ].map(([label, n]) => (
              <div key={label as string} className="flex items-center justify-between">
                <dt className="text-[0.6875rem] font-semibold">{label as string}</dt>
                <dd className="flex gap-0.5">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <StarIcon
                      key={i}
                      className={cn(
                        "size-3.5",
                        i < (n as number) ? "fill-amber-400 stroke-amber-500" : "fill-black/5 stroke-black/15",
                      )}
                    />
                  ))}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 rounded-xl bg-background p-2.5 text-[0.6875rem] leading-snug text-foreground ring-1 ring-black/5">
            “Loved the karak. Service was a bit slow tonight.”
          </p>
          <p className="mt-2.5 flex items-center gap-1.5 text-[0.6875rem] font-medium text-muted-foreground">
            <LockIcon className="size-3" /> Private · only your team sees this
          </p>
        </div>
      )
    case "game":
      return (
        <div
          aria-hidden
          className="relative flex w-full items-end justify-between gap-4 overflow-hidden rounded-2xl bg-brand-black p-4 text-white"
        >
          <span className="bg-dots-white absolute inset-0" />
          {/* A stacked tower, each block slightly offset like a real game state. */}
          <span className="relative flex flex-col items-start gap-1">
            {[
              ["w-10", "ml-3", "bg-brand-lime"],
              ["w-14", "ml-1", "bg-white/25"],
              ["w-14", "ml-2", "bg-brand-lime"],
              ["w-16", "ml-0", "bg-white/25"],
            ].map(([w, ml, bg], i) => (
              <span key={i} className={cn("h-4 rounded-[0.3125rem]", w, ml, bg)} />
            ))}
          </span>
          <span className="relative text-right">
            <span className="block text-[0.625rem] font-semibold tracking-wide text-white/60 uppercase">Score</span>
            <span className="block font-heading text-2xl font-extrabold text-brand-lime tabular-nums">128</span>
            <span className="mt-1 block text-[0.6875rem] text-white/60">Stack · optional</span>
          </span>
        </div>
      )
    case "qr":
      return (
        <div aria-hidden className="w-full rounded-2xl bg-white p-3 ring-1 ring-black/5">
          <div className="flex items-center justify-between px-1 pb-2">
            <span className="text-[0.625rem] font-semibold tracking-wide text-muted-foreground uppercase">Code</span>
            <span className="text-[0.625rem] font-semibold tracking-wide text-muted-foreground uppercase">Scans this week</span>
          </div>
          <div className="space-y-1.5">
            {[
              ["Table 4", "Terrace", 86, 100],
              ["Entrance", "Door sticker", 64, 74],
              ["Counter", "Takeaway", 31, 36],
            ].map(([label, place, scans, pct], i) => (
              <div key={label as string} className="flex items-center gap-2.5 rounded-xl bg-background p-2">
                <QrSvgMini className="size-8 shrink-0 text-brand-black" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[0.6875rem] font-bold">{label as string}</span>
                    <span className="text-[0.6875rem] font-bold tabular-nums">{scans as number}</span>
                  </span>
                  <span className="block text-[0.625rem] text-muted-foreground">{place as string}</span>
                  <span className="mt-1 block h-1 rounded-full bg-black/5">
                    <span
                      style={{ width: `${pct}%` }}
                      className={cn("block h-full rounded-full", i === 0 ? "bg-brand-lime" : "bg-black/20")}
                    />
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )
    case "nfc":
      return (
        <div aria-hidden className="w-full overflow-hidden rounded-2xl bg-white ring-1 ring-black/5">
          {/* What guests actually see: phone near the sticker → system "Open" banner → page. */}
          <div className="relative h-52 overflow-hidden bg-[radial-gradient(80%_100%_at_30%_100%,rgb(199_243_107/0.35),transparent_70%)]">
            {/* NFC sticker on the table */}
            <div className="absolute bottom-5 left-5 flex flex-col items-center gap-1.5">
              <span className="relative grid size-16 place-items-center rounded-full bg-brand-lime shadow-[0_8px_20px_-8px_rgb(0_0_0/0.35)] ring-4 ring-white">
                <span className="ripple absolute inset-0 rounded-full bg-brand-lime [--i:2]" />
                <NfcIcon className="relative size-7 text-brand-black" />
              </span>
              <span className="rounded-full bg-brand-black px-2 py-0.5 text-[0.5625rem] font-bold text-white">Table 4</span>
            </div>
            {/* Dotted path from sticker to phone (wider cards only) */}
            <svg
              viewBox="0 0 120 60"
              fill="none"
              className="absolute bottom-16 left-24 hidden h-16 w-[calc(100%-22rem)] min-w-24 sm:block"
              preserveAspectRatio="none"
            >
              <path
                d="M2 56C30 10 80 4 116 20"
                stroke="#111111"
                strokeOpacity=".3"
                strokeWidth="2"
                strokeDasharray="2 6"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            {/* Phone lock screen with the NFC banner */}
            <div className="absolute top-4 right-4 bottom-[-2rem] w-[11.5rem] rounded-[1.75rem] bg-brand-black p-1.5 shadow-[0_24px_40px_-20px_rgb(0_0_0/0.6)] sm:right-8">
              <div className="flex h-full flex-col rounded-[1.4rem] bg-[linear-gradient(160deg,#2b3324,#111111_70%)] px-2.5 pt-2 text-white">
                <span className="mx-auto h-4 w-14 rounded-full bg-black" />
                <span className="mt-2 text-center font-heading text-2xl font-extrabold tracking-tight tabular-nums">9:41</span>
                <span className="pop mt-3 flex items-start gap-2 rounded-2xl bg-white/95 p-2 text-brand-black shadow-lg [--i:3]">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-lime">
                    <NfcIcon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between text-[0.5rem] font-semibold text-black/50 uppercase">
                      NFC tag <span className="normal-case">now</span>
                    </span>
                    <span className="block text-[0.6875rem] leading-tight font-bold">Open Chai Courtyard</span>
                    <span className="block truncate text-[0.5625rem] text-black/55">mooko.app</span>
                  </span>
                </span>
              </div>
            </div>
          </div>
          {/* Three beats, each with its own icon */}
          <ol className="grid grid-cols-3 border-t border-black/5 text-center">
            {(
              [
                [NfcIcon, "Hold phone near the tag"],
                [BellIcon, "Tap the banner"],
                [Globe2Icon, "Page opens. No app"],
              ] as const
            ).map(([Icon, label]) => (
              <li
                key={label}
                className="flex flex-col items-center gap-1 px-1.5 py-2.5 [&:not(:first-child)]:border-l [&:not(:first-child)]:border-black/5"
              >
                <span className="grid size-6 place-items-center rounded-full bg-brand-black text-brand-lime">
                  <Icon className="size-3.5" />
                </span>
                <span className="text-[0.6875rem] leading-tight font-semibold">{label}</span>
              </li>
            ))}
          </ol>
        </div>
      )
    case "analytics":
      return (
        <div aria-hidden className="w-full rounded-2xl bg-white p-3 ring-1 ring-black/5">
          <div className="flex items-start justify-between gap-2 px-1">
            <span>
              <span className="block text-[0.625rem] font-semibold tracking-wide text-muted-foreground uppercase">
                Visits · 7 days
              </span>
              <span className="block font-heading text-xl font-extrabold tabular-nums">1,284</span>
            </span>
            <span className="rounded-full bg-brand-lime px-2 py-0.5 text-[0.6875rem] font-bold">+18%</span>
          </div>
          <div className="mt-2 flex h-16 items-end gap-1.5 px-1">
            {[35, 55, 40, 70, 52, 85, 62].map((h, i) => (
              <span
                key={i}
                style={{ height: `${h}%` }}
                className={cn("flex-1 rounded-t-[0.3rem]", i === 5 ? "bg-brand-lime" : "bg-black/10")}
              />
            ))}
          </div>
          <div className="mt-1 flex gap-1.5 px-1">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <span key={i} className={cn("flex-1 text-center text-[0.625rem]", i === 5 ? "font-bold" : "text-muted-foreground")}>
                {d}
              </span>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {[
              ["Menu views", "862"],
              ["QR scans", "240"],
              ["Rating", "4.6"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-background px-2 py-1.5">
                <p className="truncate text-[0.625rem] text-muted-foreground">{label}</p>
                <p className="font-heading text-sm font-extrabold tabular-nums">{value}</p>
              </div>
            ))}
          </div>
        </div>
      )
    case "team":
      return (
        <div aria-hidden className="w-full rounded-2xl bg-white p-3 ring-1 ring-black/5">
          <div className="flex gap-1.5">
            {["Gulberg", "DHA Phase 5", "+1"].map((b, i) => (
              <span
                key={b}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold",
                  i === 0 ? "bg-brand-black text-white" : "bg-background text-muted-foreground ring-1 ring-black/5",
                )}
              >
                {i < 2 ? <StoreIcon className="size-3" /> : null}
                {b}
              </span>
            ))}
          </div>
          <div className="mt-2.5 space-y-1.5">
            {[
              ["AK", "Ayesha", "Owner", "Everything"],
              ["BR", "Bilal", "Manager", "Menu, QR, feedback"],
              ["SN", "Sana", "Staff", "Sold out, feedback"],
            ].map(([initials, name, role, access]) => (
              <div key={name} className="flex items-center gap-2.5 rounded-xl bg-background p-2">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-black text-[0.625rem] font-bold text-brand-lime">
                  {initials}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.6875rem] font-bold">{name}</span>
                  <span className="block truncate text-[0.625rem] text-muted-foreground">{access}</span>
                </span>
                <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[0.625rem] font-semibold ring-1 ring-black/5">
                  {role}
                </span>
              </div>
            ))}
          </div>
        </div>
      )
  }
}

function GroupHeader({ label, title, body, className }: { label: string; title: string; body: string; className?: string }) {
  return (
    <div className={cn("reveal max-w-2xl", className)}>
      <p className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">{label}</p>
      <h3 className="mt-2 text-2xl font-extrabold text-balance sm:text-3xl">{title}</h3>
      <p className="mt-2 text-base text-pretty text-muted-foreground sm:text-lg">{body}</p>
    </div>
  )
}

function ShowcaseCard({ feature, surface, index }: { feature: ShowcaseFeature; surface: string; index?: number }) {
  const Icon = feature.icon
  return (
    <li
      className={cn(
        "reveal relative flex flex-col overflow-hidden rounded-3xl p-6 ring-1 ring-black/[0.05] transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:ring-black/[0.12] lg:p-7",
        surface,
        feature.span,
      )}
    >
      {index !== undefined ? (
        <span
          aria-hidden
          className="absolute top-5 right-6 hidden font-heading text-sm font-extrabold tracking-wide text-black/[0.07] lg:block"
        >
          {String(index).padStart(2, "0")}
        </span>
      ) : null}
      <div className={cn("flex flex-1 flex-col", feature.wide && "lg:grid lg:grid-cols-[1fr_19rem] lg:items-center lg:gap-10")}>
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-black text-brand-lime">
              <Icon className="size-4" aria-hidden />
            </span>
            <h4 className="font-bold">{feature.title}</h4>
          </div>
          <p className={cn("mt-2 text-sm leading-relaxed text-muted-foreground", feature.wide && "lg:max-w-md")}>
            {feature.body}
          </p>
        </div>
        <div className={cn("mt-6 flex flex-1 items-end", feature.wide && "lg:mt-0 lg:flex-none")}>
          <ShowcaseVisual kind={feature.visual} />
        </div>
      </div>
    </li>
  )
}

/* Featured guest showcase: the digital menu, strongest emphasis in the guest group. */

function MenuShowcase({ className }: { className?: string }) {
  return (
    <div className={cn("relative", className)}>
      {/* Soft lime aura behind the panel (desktop) */}
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-10 hidden bg-[radial-gradient(55%_65%_at_55%_45%,rgb(199_243_107/0.25),transparent_70%)] lg:block"
      />
      <div className="reveal relative overflow-hidden rounded-[2rem] bg-brand-black p-6 text-white sm:p-10 lg:p-12">
        <span aria-hidden className="bg-dots-white absolute inset-0 hidden lg:block" />
        <span
          aria-hidden
          className="absolute inset-0 hidden bg-[radial-gradient(60%_75%_at_78%_40%,rgb(199_243_107/0.14),transparent_65%)] lg:block"
        />
        <span
          aria-hidden
          className="absolute top-8 right-10 hidden font-heading text-sm font-extrabold tracking-wide text-white/[0.08] lg:block"
        >
          01
        </span>
        <div className="relative grid items-center gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
          <div>
            <span className="grid size-11 place-items-center rounded-2xl bg-brand-lime text-brand-black">
              <UtensilsIcon className="size-5" aria-hidden />
            </span>
            <h3 className="mt-5 text-2xl font-extrabold text-balance sm:text-3xl">Digital menu</h3>
            <p className="mt-2 max-w-sm text-pretty text-white/70">
              Search, categories, photos, featured items and clear sold-out labels.
            </p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {["Search", "Categories", "Photos", "Sold-out labels"].map((c) => (
                <li key={c} className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/85">
                  {c}
                </li>
              ))}
            </ul>
            <p className="mt-8 hidden text-xs font-semibold text-white/50 lg:block">
              Opens in any phone browser · nothing to download
            </p>
          </div>
          <MenuMock />
        </div>
      </div>
    </div>
  )
}

function MenuMock() {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-sm [perspective:1400px]">
      <div className="relative overflow-hidden rounded-[2rem] bg-background text-foreground ring-1 ring-white/10 transition-transform duration-700 ease-(--ease-ios) lg:[transform:rotateY(-7deg)_rotateX(2deg)] lg:hover:[transform:none] motion-reduce:transform-none">
        <div className="flex items-center justify-between bg-brand-black px-4 py-3 text-white">
          <span className="min-w-0">
            <span className="block truncate text-[0.6875rem] font-bold">Chai Courtyard</span>
            <span className="block text-[0.5625rem] font-semibold text-white/75">Digital menu</span>
          </span>
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-lime text-[0.5625rem] font-extrabold text-brand-black">
            CC
          </span>
        </div>
        <div className="p-3">
          <div className="flex items-center gap-1.5 rounded-xl bg-white px-2.5 py-2 text-[0.625rem] font-semibold text-foreground/70 ring-1 ring-black/5">
            <SearchIcon className="size-3.5" /> Search the menu
          </div>
          <div className="mt-2 flex gap-1.5">
            {["All", "Karak", "Paratha"].map((c, i) => (
              <span
                key={c}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[0.625rem] font-semibold",
                  i === 0 ? "bg-brand-black text-white" : "bg-white text-foreground/70 ring-1 ring-black/5",
                )}
              >
                {c}
              </span>
            ))}
          </div>
          <div className="mt-2.5 space-y-2">
            <MenuItemRow emoji="🫖" name="Doodh Patti Karak" price="280" />
            <MenuItemRow emoji="🥞" name="Nutella Paratha" price="540" soldOut />
            <MenuItemRow emoji="🥐" name="Kashmiri Chai" price="240" />
          </div>
        </div>
      </div>
      {/* Floating sold-out moment (desktop) */}
      <span className="absolute -right-4 -bottom-4 z-10 hidden rounded-full bg-brand-lime px-3 py-1.5 text-[0.625rem] font-bold text-brand-black shadow-[0_12px_30px_rgb(199_243_107/0.35)] sm:block">
        Nutella Paratha — sold out
      </span>
    </div>
  )
}

/* Featured owner showcase: live preview, strongest emphasis in the owner group. */

function LivePreviewShowcase({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "reveal relative grid items-center gap-10 overflow-hidden rounded-[2rem] bg-white p-6 shadow-[0_20px_50px_rgb(17_17_17/0.06)] ring-1 ring-black/[0.06] sm:p-10 lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:p-12",
        className,
      )}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(40%_60%_at_12%_8%,rgb(199_243_107/0.25),transparent_60%)]"
      />
      <span
        aria-hidden
        className="absolute top-6 right-8 hidden font-heading text-sm font-extrabold tracking-wide text-black/[0.07] lg:block"
      >
        07
      </span>
      <LivePreviewVisual />
      <div>
        <span className="grid size-11 place-items-center rounded-2xl bg-brand-black text-brand-lime">
          <SmartphoneIcon className="size-5" aria-hidden />
        </span>
        <h3 className="mt-5 text-2xl font-extrabold text-balance sm:text-3xl">Live page preview</h3>
        <p className="mt-2 max-w-sm text-pretty text-muted-foreground">
          See exactly how your restaurant page looks on a smartphone while making changes. Preview instantly and test it with your
          QR code.
        </p>
        <ul className="mt-6 space-y-2 text-sm">
          <li className="flex items-center gap-2.5 rounded-full bg-background px-4 py-2.5 ring-1 ring-black/5">
            <CheckIcon className="size-4 shrink-0 text-success" aria-hidden />
            Changes appear instantly, in a phone frame
          </li>
          <li className="flex items-center gap-2.5 rounded-full bg-background px-4 py-2.5 ring-1 ring-black/5">
            <CheckIcon className="size-4 shrink-0 text-success" aria-hidden />
            Test the live page with your own QR code
          </li>
        </ul>
      </div>
    </div>
  )
}

function LivePreviewVisual() {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md pb-6">
      {/* Editing panel */}
      <div className="absolute -top-4 right-2 z-10 hidden w-44 rounded-2xl bg-white p-3 shadow-[0_16px_40px_rgb(17_17_17/0.14)] ring-1 ring-black/5 sm:block">
        <p className="text-[0.5625rem] font-semibold tracking-wide text-muted-foreground uppercase">Editing</p>
        <div className="mt-2 space-y-1.5">
          {(
            [
              ["Cover photo", true],
              ["Opening hours", true],
              ["Menu items", true],
              ["Wi-Fi", false],
            ] as [string, boolean][]
          ).map(([label, on]) => (
            <div key={label} className="flex items-center justify-between gap-2">
              <span className="truncate text-[0.625rem] font-semibold">{label}</span>
              <span className={cn("h-4 w-7 shrink-0 rounded-full p-0.5", on ? "bg-brand-lime" : "bg-black/10")}>
                <span className={cn("block size-3 rounded-full bg-white transition-transform", on && "translate-x-3")} />
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-black/5 pt-2">
          <span className="text-[0.5625rem] font-medium text-muted-foreground">Saves instantly</span>
          <span className="rounded-full bg-brand-black px-2.5 py-1 text-[0.5625rem] font-bold text-brand-lime">Save</span>
        </div>
      </div>
      {/* Phone */}
      <div className="mx-auto w-56 rounded-[2.4rem] bg-brand-black p-2 shadow-[0_30px_70px_rgb(17_17_17/0.22)] transition-transform duration-700 ease-(--ease-ios) [perspective:1400px] lg:[transform:rotateY(6deg)] lg:hover:[transform:none] motion-reduce:transform-none">
        <div className="overflow-hidden rounded-[2rem] bg-background">
          <div className="relative z-10 h-20 bg-[radial-gradient(circle_at_20%_80%,#c7f36b_0,transparent_45%),linear-gradient(140deg,#3a3d36,#111)]">
            <span className="absolute top-2 left-3 inline-flex items-center gap-1 rounded-full bg-brand-lime px-1.5 py-0.5 text-[0.5rem] font-bold">
              <span className="size-1 rounded-full bg-brand-black" /> Live
            </span>
          </div>
          <div className="relative z-10 -mt-5 flex flex-col items-center px-3 pb-3">
            <span className="grid size-9 place-items-center rounded-xl border-2 border-white bg-brand-lime text-[0.5625rem] font-extrabold">
              CC
            </span>
            <span className="mt-1.5 h-1.5 w-20 rounded-full bg-black/20" />
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-brand-lime px-2 py-0.5 text-[0.5rem] font-bold">
              <span className="size-1 rounded-full bg-brand-black" /> Open · till 11 PM
            </span>
            <span className="mt-2 flex h-7 w-full items-center justify-between rounded-xl bg-brand-black px-2.5 text-[0.5625rem] font-semibold text-white">
              View menu
              <span className="grid size-4 place-items-center rounded-full bg-white/20">
                <ArrowRightIcon className="size-2.5" />
              </span>
            </span>
            <span className="mt-1.5 grid w-full grid-cols-2 gap-1.5">
              <span className="flex items-center gap-1.5 rounded-xl bg-white p-2 ring-1 ring-black/5">
                <WifiIcon className="size-3" />
                <span className="text-[0.5625rem] font-bold">Wi-Fi</span>
              </span>
              <span className="flex items-center gap-1.5 rounded-xl bg-white p-2 ring-1 ring-black/5">
                <MessageSquareHeartIcon className="size-3" />
                <span className="text-[0.5625rem] font-bold">Feedback</span>
              </span>
            </span>
          </div>
        </div>
      </div>
      {/* QR test card */}
      <div className="absolute bottom-1 -left-2 flex items-center gap-2 rounded-xl bg-white p-2 pr-3 shadow-[0_12px_30px_rgb(17_17_17/0.15)] ring-1 ring-black/5 sm:-left-6">
        <span className="absolute -top-1 -left-1 size-2 rounded-full bg-brand-lime ring-2 ring-white" />
        <QrSvgMini className="size-10 text-brand-black" />
        <span className="text-[0.5625rem] leading-tight font-semibold">
          Test on
          <br />
          your phone
          <span className="mt-0.5 block text-[0.5rem] font-medium text-muted-foreground">mooko.app</span>
        </span>
      </div>
    </div>
  )
}

export function FeaturesSection() {
  return (
    <Section
      id="features"
      eyebrow="What Mooko does"
      title="Everything your guests need. One simple experience."
      intro="From browsing the menu to connecting to Wi-Fi, Mooko brings your restaurant essentials together in one fast, mobile-friendly page. No app downloads. No unnecessary steps."
      background={
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[26rem] bg-[radial-gradient(60%_80%_at_50%_0%,rgb(199_243_107/0.18),transparent_70%)]"
        />
      }
      className="scroll-mt-16 bg-white"
    >
      <GroupHeader
        label="For your guests"
        title="A better visit starts here."
        body="Give every guest a smoother, more convenient way to experience your restaurant."
      />
      <MenuShowcase className="mt-10" />
      <ul className="mt-4 grid gap-4 lg:grid-cols-12">
        {GUEST_FEATURES.map((f, i) => (
          <ShowcaseCard key={f.title} feature={f} surface="bg-background" index={i + 2} />
        ))}
      </ul>

      {/* Owner experience: lime-tinted panel with a subtle dashboard grid */}
      <div className="relative mt-16 overflow-hidden rounded-[2.5rem] bg-[#F3F8E4] p-4 ring-1 ring-brand-lime/30 sm:p-8 lg:p-14">
        <span
          aria-hidden
          className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent_0_31px,rgb(17_17_17/0.035)_31px_32px),repeating-linear-gradient(90deg,transparent_0_31px,rgb(17_17_17/0.035)_31px_32px)]"
        />
        <div className="relative">
          <GroupHeader
            label="For restaurant owners & teams"
            title="Your restaurant. Your control."
            body="Simple tools to manage your digital guest experience, understand customer interactions and keep everything organized."
          />
          <LivePreviewShowcase className="mt-10" />
          <ul className="mt-4 grid gap-4 lg:grid-cols-2">
            {OWNER_FEATURES.map((f, i) => (
              <ShowcaseCard key={f.title} feature={f} surface="bg-white" index={i + 8} />
            ))}
          </ul>
        </div>
      </div>
    </Section>
  )
}

/* ---------------- How it works ---------------- */

const STEPS = [
  {
    title: "Register your restaurant",
    body: "Your name, email and restaurant details. About two minutes. Your page goes live instantly with a 30-day free trial.",
  },
  { title: "Set up your page", body: "Logo, cover, menu, hours, Wi-Fi and links, with a live phone preview as you go." },
  { title: "Place QR codes and NFC tags", body: "A code per table or counter. Print ready-made table cards, or write NFC tags." },
  { title: "Guests tap and go", body: "Menu, Wi-Fi, directions and private feedback, right in their browser." },
]

const FAQ = [
  {
    q: "Do guests need an app?",
    a: "No. Your page opens in any phone browser. Owners can optionally install the dashboard as an app.",
  },
  {
    q: "Do I need special hardware?",
    a: "No. QR codes print on any printer. Any standard NFC sticker works, written with a free phone app.",
  },
  {
    q: "Is feedback published?",
    a: "No. Comments go only to you. Your page can show your average guest rating once you have five ratings, and you can switch that off.",
  },
  {
    q: "Do you filter who is asked for a Google review?",
    a: "Never. Every guest sees the same optional Google review link, whatever rating they gave.",
  },
  { q: "Can my staff use it?", a: "Yes. Staff can mark menu items sold out and read feedback, and nothing else." },
]

export function HowItWorksSection() {
  return (
    <Section
      id="how-it-works"
      title="From sign-up to first scan in an afternoon."
      intro="No hardware to buy, nothing for guests to install, no training for your team."
      className="scroll-mt-16 bg-brand-lime"
      onLime
    >
      <div className="grid gap-10 lg:grid-cols-2">
        <div className="relative">
          {/* Subtle lime glow behind the process; inset matches safe-px so it never overflows the viewport */}
          <span
            aria-hidden
            className="pointer-events-none absolute -inset-x-4 -inset-y-10 bg-[radial-gradient(55%_60%_at_35%_25%,rgb(199_243_107/0.22),transparent_70%)]"
          />
          <ol className="relative space-y-3">
            {/* Connecting line draws itself as the section enters the viewport */}
            <span aria-hidden className="grow-line absolute top-6 bottom-6 left-10 w-px origin-top bg-black/10" />
            {STEPS.map((s, i) => (
              <li key={s.title} className="reveal flex gap-4 rounded-3xl bg-white p-5 ring-1 ring-black/[0.05]">
                <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-brand-black font-heading font-bold text-brand-lime shadow-[0_0_0_4px_rgb(199_243_107/0.35)]">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-bold">{s.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold tracking-wide text-brand-black/75 uppercase">Questions owners ask</h3>
          <div className="space-y-2.5">
            {FAQ.map((f) => (
              <details key={f.q} className="group reveal relative overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.05]">
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 w-[3px] bg-brand-lime opacity-0 transition-opacity duration-300 group-open:opacity-100"
                />
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDownIcon
                    className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                    aria-hidden
                  />
                </summary>
                <p className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </Section>
  )
}

/* ---------------- Pricing ---------------- */

const PERIOD: Record<string, string> = { monthly: "month", yearly: "year", quarterly: "quarter" }
// Everything below exists in V1 and is included on every plan. Plans differ only by limits.
const INCLUDED = [
  "Your restaurant page",
  "Digital menu with photos",
  "Wi-Fi, location and hours",
  "Private guest feedback",
  "Print-ready QR table cards",
]
// lg layout keeps the admin's sort order; below lg the featured plan is first in the DOM (mobile-first).
const LG_ORDER = ["lg:order-1", "lg:order-2", "lg:order-3", "lg:order-4", "lg:order-5", "lg:order-6"]

/** Home page: plan cards + a pointer to the full pricing page. */
export function PricingSection() {
  return (
    <Section
      id="pricing"
      title="Simple plans. No surprises."
      intro="Every plan includes the full guest page. Plans differ by branches, menu items, team members and QR/NFC codes."
      className="scroll-mt-16 bg-white"
    >
      <PlanCards />
      <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
        <span>No setup fee. Cancel anytime. Prices in PKR.</span>
        <Link
          href="/pricing"
          className="inline-flex min-h-11 items-center gap-1 font-semibold text-foreground underline-offset-4 hover:underline"
        >
          How billing works <ArrowRightIcon className="size-4" aria-hidden />
        </Link>
      </p>
    </Section>
  )
}

/** Plan cards (async, streamed). Used on / and /pricing. */
export function PlanCards() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-5 lg:grid-cols-3" aria-busy="true" aria-label="Loading plans">
          <Skeleton className="h-96 rounded-[2rem]" />
          <Skeleton className="h-96 rounded-[2rem]" />
          <Skeleton className="h-96 rounded-[2rem]" />
        </div>
      }
    >
      <Plans />
    </Suspense>
  )
}

async function Plans() {
  const plans = await getPublicPlans()
  if (plans.length === 0) {
    return (
      <p className="rounded-3xl bg-background p-8 text-center text-muted-foreground ring-1 ring-black/[0.05]">
        Plans are being finalised.{" "}
        <Link href="/#contact" className="font-semibold text-foreground underline underline-offset-4">
          Contact us
        </Link>{" "}
        for a quote.
      </p>
    )
  }
  const featuredId = (plans.find((p) => p.isFeatured) ?? (plans.length > 1 ? plans[1] : undefined))?.id ?? null
  const withOrder = plans.map((p, i) => ({ plan: p, lgOrder: LG_ORDER[i] ?? "" }))
  // Mobile: featured plan first. Desktop (lg): original order via `order`.
  const domOrder = [...withOrder.filter((x) => x.plan.id === featuredId), ...withOrder.filter((x) => x.plan.id !== featuredId)]
  return (
    <ul className={cn("grid gap-5 [&>li]:min-w-0", plans.length > 1 && "md:grid-cols-2", plans.length > 2 && "lg:grid-cols-3")}>
      {domOrder.map(({ plan, lgOrder }) => (
        <PlanCard key={plan.id} plan={plan} featured={plan.id === featuredId} className={lgOrder} />
      ))}
    </ul>
  )
}

function perBranch(plan: PublicPlan) {
  const b = plan.limits.branches
  if (plan.contactSales || !b || b < 2 || plan.priceMinor <= 0) return null
  // Rounded to the nearest PKR 100: "about PKR 1,000 per branch".
  const each = Math.round(plan.priceMinor / b / 10000) * 10000
  return `About ${formatMoney(each)} per branch`
}

function limitLines(plan: PublicPlan) {
  if (plan.contactSales) {
    return ["As many branches as you need", "Limits agreed with you", "Menu items, team and codes to match"]
  }
  const l = plan.limits
  return [
    l.branches !== undefined ? `${l.branches} ${l.branches === 1 ? "branch" : "branches"}` : "Unlimited branches",
    l.menu_items !== undefined ? `Up to ${l.menu_items} menu items` : "Unlimited menu items",
    l.team_members !== undefined ? `${l.team_members} team members` : "Unlimited team members",
    l.access_points !== undefined ? `${l.access_points} QR/NFC codes` : "Unlimited QR/NFC codes",
  ]
}

function PlanCard({ plan, featured, className }: { plan: PublicPlan; featured: boolean; className?: string }) {
  const per = perBranch(plan)
  const lines = [...limitLines(plan), ...INCLUDED]
  const headingId = `plan-${plan.slug}`
  return (
    <li
      aria-labelledby={headingId}
      className={cn(
        "reveal relative flex overflow-hidden rounded-[2rem] transition-transform duration-300 hover:-translate-y-1",
        featured
          ? "bg-brand-black text-white ring-1 ring-brand-black"
          : // Solid white + visible border + shadow: an active card, not a disabled one.
            "bg-white ring-1 ring-black/15 shadow-[0_1px_2px_rgb(17_17_17/0.06),0_8px_24px_rgb(17_17_17/0.06)] hover:shadow-[0_12px_30px_rgb(17_17_17/0.1)]",
        className,
      )}
    >
      {featured ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(65%_50%_at_50%_0%,rgb(199_243_107/0.16),transparent_70%)]"
        />
      ) : null}
      <div className="relative flex flex-1 flex-col p-7">
        <div className="flex items-center justify-between gap-3">
          <h3 id={headingId} className="text-xl font-bold">
            {plan.name}
          </h3>
          {featured ? (
            <span className="rounded-full bg-brand-lime px-3 py-1 text-xs font-bold text-brand-black">Most popular</span>
          ) : null}
        </div>
        {plan.description ? (
          <p className={cn("mt-1 text-sm", featured ? "text-white/75" : "text-foreground/70")}>{plan.description}</p>
        ) : null}
        <p className="mt-6 flex flex-wrap items-baseline gap-x-1">
          {plan.contactSales ? (
            <span className="font-heading text-4xl font-extrabold tracking-[-0.03em]">Custom</span>
          ) : (
            <>
              <span className="font-heading text-4xl font-extrabold tracking-[-0.03em] tabular-nums">
                {formatMoney(plan.priceMinor)}
              </span>
              <span className={featured ? "text-white/75" : "text-foreground/70"}>
                / {PERIOD[plan.billingPeriod] ?? plan.billingPeriod}
              </span>
            </>
          )}
        </p>
        <p className={cn("mt-1 min-h-5 text-sm font-medium", featured ? "text-brand-lime" : "text-foreground/70")}>
          {plan.contactSales ? "Priced for your group" : per}
        </p>
        <ul className="mt-6 flex-1 space-y-2 text-sm">
          {lines.map((line) => (
            <li key={line} className="flex items-start gap-2">
              <CheckIcon className={cn("mt-0.5 size-4 shrink-0", featured ? "text-brand-lime" : "text-success")} aria-hidden />
              {line}
            </li>
          ))}
        </ul>
        <Button
          asChild
          size="lg"
          className={cn(
            "mt-8 h-12 rounded-full text-base",
            featured
              ? "bg-brand-lime text-brand-black hover:bg-brand-lime-strong"
              : "bg-brand-black text-white hover:bg-brand-black/90",
          )}
        >
          {plan.contactSales ? (
            <Link href="/#contact">
              Contact us <span className="sr-only">about the {plan.name} plan</span>
            </Link>
          ) : (
            <Link href="/register">
              Start free trial <span className="sr-only">on {plan.name}</span>
            </Link>
          )}
        </Button>
      </div>
    </li>
  )
}

const BILLING_STEPS = [
  {
    icon: StoreIcon,
    title: "Sign up and go live",
    body: "Your page is live straight away with a 30-day free trial. No card needed.",
  },
  {
    icon: BadgeCheckIcon,
    title: "Choose your plan",
    body: "Pick Starter or Growth in Billing whenever you're ready. For Chain, we agree limits and a price with you.",
  },
  {
    icon: ReceiptTextIcon,
    title: "Pay and send the receipt",
    body: "Pay by bank transfer or mobile wallet and upload the receipt. We verify it, usually within one working day.",
  },
]

/** /pricing: how billing works, in three steps. */
export function BillingExplainer() {
  return (
    <section aria-labelledby="billing-title" className="safe-px py-16 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <h2 id="billing-title" className="reveal text-3xl font-extrabold text-balance sm:text-4xl">
          How billing works
        </h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3 [&>li]:min-w-0">
          {BILLING_STEPS.map((s, i) => (
            <li key={s.title} className="reveal rounded-3xl bg-white p-6 ring-1 ring-black/10">
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-black text-brand-lime">
                  <s.icon className="size-5" aria-hidden />
                </span>
                <span className="text-sm font-semibold text-foreground/70">Step {i + 1}</span>
              </div>
              <h3 className="mt-4 text-lg font-bold">{s.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-foreground/75">{s.body}</p>
            </li>
          ))}
        </ol>
        <p className="reveal mt-6 inline-flex items-center gap-2 rounded-full bg-brand-lime px-4 py-2 text-sm font-semibold text-brand-black">
          <CheckIcon className="size-4" aria-hidden /> No setup fee. Cancel anytime.
        </p>
      </div>
    </section>
  )
}

const PRICING_FAQ = [
  {
    q: "What happens when I reach a limit?",
    a: "You can't add more of that thing (for example a new QR code) until you upgrade or remove one. Everything you already have keeps working: we never hide menus or switch off codes. You'll see a heads-up in your dashboard at 80%.",
  },
  {
    q: "Can I switch plans?",
    a: "Yes, any time from Billing. An upgrade applies as soon as your payment is verified. If you move to a smaller plan while you're over its limits, nothing is removed; you just can't add more until you're back under.",
  },
  {
    q: "How does invoicing work?",
    a: "Plans are billed monthly in PKR. Billing shows the exact amount and our bank and wallet details. Pay, upload the receipt, and we verify it, usually within one working day. Chain plans are invoiced directly by our team.",
  },
  {
    q: "What happens after the free trial?",
    a: "Your 30-day trial includes everything. Choose a plan before it ends to stay online. If a payment is late, your page keeps working for a 7-day grace period first.",
  },
]

export function PricingFaq() {
  return (
    <section aria-labelledby="pricing-faq-title" className="safe-px pb-16 sm:pb-20">
      <div className="mx-auto max-w-3xl">
        <h2 id="pricing-faq-title" className="reveal text-3xl font-extrabold text-balance sm:text-4xl">
          Questions
        </h2>
        <div className="mt-6 divide-y divide-black/10 overflow-hidden rounded-3xl bg-white ring-1 ring-black/10">
          {PRICING_FAQ.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDownIcon
                  className="size-5 shrink-0 text-foreground/60 transition-transform group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <p className="px-5 pb-5 text-sm leading-relaxed text-foreground/75">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------------- About ---------------- */

const PRINCIPLES = [
  {
    icon: SmartphoneIcon,
    title: "Mobile first, always",
    body: "Light, fast pages that work on small screens and busy mobile networks.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Private by design",
    body: "No ads, no tracking cookies. Wi-Fi passwords encrypted. Comments never published.",
  },
  { icon: StarIcon, title: "Honest reviews", body: "We never filter who gets asked for a Google review." },
  {
    icon: HeartHandshakeIcon,
    title: "Built for Pakistan",
    body: "PKR prices, WhatsApp, multiple branches: how restaurants here actually run.",
  },
]

export function AboutSection() {
  return (
    <section id="about" aria-labelledby="about-title" className="safe-px cv-auto scroll-mt-16 overflow-hidden py-16 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2 lg:gap-16">
        {/* Left: white editorial column */}
        <div className="reveal flex max-w-md flex-col justify-center">
          <p className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Why Mooko</p>
          <h2 id="about-title" className="mt-3 text-3xl font-extrabold text-balance sm:text-4xl">
            Hospitality, one tap away.
          </h2>
          <p className="mt-3 text-lg text-pretty text-muted-foreground">
            Guests shouldn&apos;t have to wave down a waiter for the Wi-Fi password or a menu. Mooko puts everything they reach
            for on one page, and gives restaurants a calm, honest way to hear from their guests.
          </p>
        </div>
        {/* Right: lime-tinted panel with slow abstract shapes */}
        <div className="relative overflow-hidden rounded-[2.5rem] bg-[#F3F8E4] p-8 ring-1 ring-brand-lime/30 sm:p-10 lg:p-12">
          <span
            aria-hidden
            className="absolute inset-0 bg-[repeating-linear-gradient(115deg,transparent_0_23px,rgb(17_17_17/0.03)_23px_24px)]"
          />
          <span
            aria-hidden
            className="float-slow absolute -top-10 -right-10 size-40 rounded-full border-2 border-brand-lime/40"
          />
          <span
            aria-hidden
            className="float-slow absolute -bottom-8 -left-8 size-24 rounded-full border border-black/10 [animation-delay:-5s]"
          />
          <ul className="relative grid gap-8 sm:grid-cols-2">
            {PRINCIPLES.map(({ icon, title, body }) => (
              <li key={title} className="reveal">
                <IconBadge icon={icon} dark={false} />
                <h3 className="mt-4 font-bold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

/* ---------------- Contact ---------------- */

export function ContactSection() {
  return (
    <Section
      id="contact"
      title="Let's talk."
      intro="Questions, a demo, or help with your page? Message us on WhatsApp or use the form."
      className="scroll-mt-16 bg-white"
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="flex flex-col gap-3">
          <a
            href={SUPPORT_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="pressable group flex items-center gap-4 rounded-3xl bg-brand-black p-5 text-white"
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-lime text-brand-black">
              <MessageCircleIcon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Chat on WhatsApp</span>
              <span className="block text-sm text-white/70 tabular-nums">{SUPPORT_WHATSAPP_DISPLAY}</span>
            </span>
            <ArrowUpRightIcon
              className="size-5 shrink-0 text-white/60 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden
            />
            <span className="sr-only">(opens WhatsApp)</span>
          </a>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="pressable group flex items-center gap-4 rounded-3xl bg-background p-5 ring-1 ring-black/[0.05] transition-shadow hover:ring-black/[0.12]"
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white ring-1 ring-black/[0.05]">
              <MailIcon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Email us</span>
              <span className="block truncate text-sm text-muted-foreground">{SUPPORT_EMAIL}</span>
            </span>
            <ArrowUpRightIcon
              className="size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden
            />
          </a>
          {/* Fills the remaining column height on desktop so both columns end together. */}
          <div className="relative flex flex-1 flex-col justify-between gap-6 overflow-hidden rounded-3xl bg-brand-lime p-6">
            <span aria-hidden className="bg-dots absolute inset-0" />
            <div className="relative">
              <span className="grid size-12 place-items-center rounded-2xl bg-brand-black text-brand-lime">
                <StoreIcon className="size-5" aria-hidden />
              </span>
              <p className="mt-4 font-heading text-xl font-extrabold">Ready to start?</p>
              <p className="mt-1 text-sm text-brand-black/70">Register in two minutes. 30-day free trial, no credit card.</p>
            </div>
            <Button
              asChild
              size="lg"
              className="group relative h-12 w-full rounded-full bg-brand-black text-base text-white hover:bg-brand-black/85 sm:w-fit sm:px-7"
            >
              <Link href="/register">
                Register your restaurant
                <ArrowRightIcon className="transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
        <ContactForm />
      </div>
    </Section>
  )
}
