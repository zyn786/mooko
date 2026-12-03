import Link from "next/link"
import { Suspense } from "react"
import type { ReactNode } from "react"
import {
  ArrowRightIcon,
  BarChart3Icon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  CopyIcon,
  GamepadIcon,
  HeartHandshakeIcon,
  MailIcon,
  MapPinIcon,
  MessageCircleIcon,
  MessageSquareHeartIcon,
  NavigationIcon,
  NfcIcon,
  PhoneIcon,
  QrCodeIcon,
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
    <span className={cn("grid size-11 place-items-center rounded-2xl", dark ? "bg-brand-black text-brand-lime" : "bg-brand-lime text-brand-black")}>
      <Icon className="size-5" aria-hidden />
    </span>
  )
}

/* ---------------- Features ---------------- */

type ShowcaseVisual = "wifi" | "location" | "hours" | "feedback" | "game" | "qr" | "nfc" | "analytics" | "team"

type ShowcaseFeature = { icon: LucideIcon; title: string; body: string; visual: ShowcaseVisual; span?: string; wide?: boolean }

const GUEST_FEATURES: ShowcaseFeature[] = [
  { icon: WifiIcon, title: "Instant Wi-Fi access", body: "Let guests connect without asking for the password. Display network details and make copying the password effortless.", visual: "wifi", span: "lg:col-span-7", wide: true },
  { icon: MapPinIcon, title: "Location & contact", body: "Make it easy to find you, get directions, call your restaurant or start a WhatsApp conversation.", visual: "location", span: "lg:col-span-5" },
  { icon: ClockIcon, title: "Opening hours", body: "Show today's opening hours and live open or closed status, based on your restaurant's local time zone.", visual: "hours", span: "lg:col-span-5" },
  { icon: MessageSquareHeartIcon, title: "Private guest feedback", body: "Understand what guests think through private ratings and comments, delivered directly to your restaurant.", visual: "feedback", span: "lg:col-span-4" },
  { icon: GamepadIcon, title: "Entertainment while they wait", body: "Give guests something fun to do with an optional mini-game they can play while waiting for their order.", visual: "game", span: "lg:col-span-3" },
]

const OWNER_FEATURES: ShowcaseFeature[] = [
  { icon: QrCodeIcon, title: "QR codes for every table", body: "Create unique QR codes for individual tables, counters or other areas. Understand where guests interact with your restaurant.", visual: "qr" },
  { icon: NfcIcon, title: "NFC tap-to-connect", body: "Write your Mooko link to compatible NFC tags and let guests access your page with a tap instead of scanning.", visual: "nfc" },
  { icon: BarChart3Icon, title: "Meaningful analytics", body: "Understand how guests interact with your restaurant through visits, QR scans, menu views and feedback ratings, without invasive personal tracking.", visual: "analytics" },
  { icon: UsersIcon, title: "Teams & multiple branches", body: "Bring your restaurant team together with role-based access. Manage owners, managers and staff across multiple restaurant locations.", visual: "team" },
]

/* Small presentational mockups (aria-hidden): isolated UI fragments, not real app screens. */

function VisualFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div aria-hidden className={cn("rounded-2xl bg-background p-3 ring-1 ring-black/5", className)}>
      {children}
    </div>
  )
}

function MenuItemRow({ emoji, name, price, soldOut = false }: { emoji: string; name: string; price?: string; soldOut?: boolean }) {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-white p-1.5 pr-2.5 ring-1 ring-black/5">
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#F3F8E4] text-sm">{emoji}</span>
      <span className={cn("min-w-0 flex-1 truncate text-[0.6875rem] font-semibold text-foreground", soldOut && "line-through")}>{name}</span>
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
        <VisualFrame className="w-full">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-black text-brand-lime">
              <WifiIcon className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.5625rem] font-semibold tracking-wide text-muted-foreground uppercase">Guest Wi-Fi</span>
              <span className="block text-xs font-bold">Mooko-Guest</span>
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[0.625rem] font-semibold text-foreground/75 ring-1 ring-black/5">
              <LockIcon className="size-3" /> Password · ••••••••
            </span>
            <span className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-brand-black text-[0.6875rem] font-semibold text-white">
              <CopyIcon className="size-3" /> Copy password
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-lime/70 px-2.5 py-1 text-[0.625rem] font-bold text-brand-black">
              <CheckIcon className="size-3" /> Copied
            </span>
          </div>
        </VisualFrame>
      )
    case "location":
      return (
        <div aria-hidden className="bg-dots relative w-full overflow-hidden rounded-2xl bg-white ring-1 ring-black/5">
          <div className="relative grid h-24 place-items-center">
            <span className="absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_40%,rgb(199_243_107/0.3),transparent_70%)]" />
            <span className="relative grid size-9 place-items-center rounded-full bg-brand-black text-brand-lime shadow-[0_0_0_6px_rgb(199_243_107/0.35)]">
              <MapPinIcon className="size-4" />
            </span>
          </div>
          <div className="space-y-1.5 p-3">
            <div className="flex h-9 items-center gap-2 rounded-full bg-background px-3 ring-1 ring-black/5">
              <NavigationIcon className="size-3.5" />
              <span className="text-[0.6875rem] font-semibold">Open in Maps</span>
            </div>
            <div className="flex h-9 items-center gap-2 rounded-full bg-background px-3 ring-1 ring-black/5">
              <PhoneIcon className="size-3.5" />
              <span className="text-[0.6875rem] font-semibold">Call restaurant</span>
            </div>
            <div className="flex h-9 items-center gap-2 rounded-full bg-background px-3 ring-1 ring-black/5">
              <MessageCircleIcon className="size-3.5" />
              <span className="text-[0.6875rem] font-semibold">WhatsApp</span>
            </div>
          </div>
        </div>
      )
    case "hours":
      return (
        <VisualFrame className="w-full">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-lime px-2.5 py-1 text-[0.625rem] font-bold">
            <span className="size-1.5 rounded-full bg-brand-black" /> Open · till 11 PM
          </span>
          <dl className="mt-3 space-y-1.5">
            {[
              ["Mon – Thu", "9 AM – 11 PM"],
              ["Fri – Sun", "9 AM – 12 AM"],
            ].map(([d, h]) => (
              <div key={d} className="flex items-center justify-between rounded-full bg-white px-3 py-2 ring-1 ring-black/5">
                <dt className="text-[0.6875rem] font-semibold">{d}</dt>
                <dd className="text-[0.6875rem] font-medium text-muted-foreground tabular-nums">{h}</dd>
              </div>
            ))}
          </dl>
        </VisualFrame>
      )
    case "feedback":
      return (
        <div aria-hidden className="w-full rounded-2xl bg-white p-4 ring-1 ring-black/5">
          <span className="inline-flex gap-0.5 rounded-full bg-background px-2.5 py-1.5 ring-1 ring-black/5">
            {[0, 1, 2, 3, 4].map((i) => (
              <StarIcon key={i} className="size-3.5 fill-amber-400 stroke-amber-500" />
            ))}
          </span>
          <p className="mt-2.5 rounded-2xl bg-background p-2.5 text-[0.6875rem] leading-snug text-foreground ring-1 ring-black/5">“Everything was great tonight!”</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-lime/70 px-2.5 py-1 text-[0.625rem] font-bold text-brand-black">
              <CheckIcon className="size-3" /> Submitted
            </span>
            <span className="text-[0.625rem] font-medium text-muted-foreground">Private · Only your team can read this</span>
          </div>
        </div>
      )
    case "game":
      return (
        <div aria-hidden className="flex w-full items-center justify-between gap-4 rounded-2xl bg-brand-black p-4 text-white">
          <span className="grid grid-cols-3 gap-1">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} className={cn("size-5 rounded-[0.3125rem]", i % 2 ? "bg-white/20" : "bg-brand-lime")} />
            ))}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-bold">Stack</span>
            <span className="block text-[0.625rem] text-white/60">Swipe to play · Optional</span>
          </span>
          <span className="shrink-0 rounded-full bg-brand-lime px-2.5 py-1 text-[0.625rem] font-extrabold text-brand-black tabular-nums">128</span>
        </div>
      )
    case "qr":
      return (
        <div aria-hidden className="grid w-full grid-cols-2 gap-2">
          {["Table 1", "Table 2", "Table 3", "Table 4"].map((label) => (
            <div key={label} className="flex items-center gap-2 rounded-xl bg-white p-2 ring-1 ring-black/5">
              <QrSvgMini className="size-9 shrink-0 text-brand-black" />
              <span className="min-w-0">
                <span className="block truncate text-[0.6875rem] font-bold">{label}</span>
                <span className="block text-[0.5625rem] text-muted-foreground">Dining</span>
              </span>
            </div>
          ))}
        </div>
      )
    case "nfc":
      return (
        <div aria-hidden className="w-full">
          <div className="mx-auto flex h-28 w-full max-w-64 items-center justify-center gap-2">
            <div className="h-24 w-14 shrink-0 rounded-xl bg-brand-black p-1">
              <div className="grid h-full w-full place-items-center rounded-lg bg-background ring-1 ring-black/5">
                <span className="size-2 rounded-full bg-brand-lime" />
              </div>
            </div>
            <span className="relative grid size-14 shrink-0 place-items-center">
              <span className="signal absolute inset-0 rounded-full border-2 border-brand-lime [--i:0]" />
              <span className="signal absolute inset-1.5 rounded-full border-2 border-brand-lime [--i:1]" />
              <span className="signal absolute inset-4 rounded-full border-2 border-brand-lime [--i:2]" />
              <NfcIcon className="relative size-4 text-brand-black" />
            </span>
            <div className="w-16 shrink-0 rounded-2xl bg-brand-black p-3 text-center text-brand-lime ring-4 ring-brand-lime/20">
              <NfcIcon className="mx-auto size-4" />
              <span className="mt-1 block text-[0.5625rem] font-bold">Tap to connect</span>
            </div>
          </div>
          <p className="mt-2 text-center text-[0.625rem] font-medium text-muted-foreground">Works with any standard NFC tag</p>
        </div>
      )
    case "analytics":
      return (
        <div aria-hidden className="w-full">
          <div className="grid grid-cols-2 gap-2">
            {[
              ["Visits", "1,284"],
              ["Menu views", "862"],
              ["QR scans", "240"],
              ["Avg rating", "4.6 ★"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-white p-2.5 ring-1 ring-black/5">
                <p className="text-[0.5625rem] font-semibold tracking-wide text-muted-foreground uppercase">{label}</p>
                <p className="mt-0.5 font-heading text-sm font-extrabold tabular-nums">{value}</p>
              </div>
            ))}
          </div>
          <div className="mt-2 flex h-14 items-end gap-1 rounded-xl bg-white p-2.5 ring-1 ring-black/5">
            {[35, 55, 40, 70, 52, 85, 62].map((h, i) => (
              <span key={i} style={{ height: `${h}%` }} className={cn("flex-1 rounded-t-[0.25rem]", i === 5 ? "bg-brand-lime" : "bg-black/10")} />
            ))}
          </div>
        </div>
      )
    case "team":
      return (
        <div aria-hidden className="w-full space-y-2">
          {[
            ["O", "Owner", "All access"],
            ["M", "Manager", "Menu & feedback"],
            ["S", "Staff", "Sold out & feedback"],
          ].map(([letter, role, access]) => (
            <div key={role} className="flex items-center gap-2.5 rounded-xl bg-white p-2.5 ring-1 ring-black/5">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-black text-[0.625rem] font-bold text-brand-lime">{letter}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.6875rem] font-bold">{role}</span>
                <span className="block text-[0.5625rem] text-muted-foreground">{access}</span>
              </span>
            </div>
          ))}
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
        <span aria-hidden className="absolute top-5 right-6 hidden font-heading text-sm font-extrabold tracking-wide text-black/[0.07] lg:block">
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
          <p className={cn("mt-2 text-sm leading-relaxed text-muted-foreground", feature.wide && "lg:max-w-md")}>{feature.body}</p>
        </div>
        <div className={cn("mt-6 flex-1", feature.wide && "lg:mt-0 lg:flex-none")}>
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
      <span aria-hidden className="pointer-events-none absolute -inset-10 hidden bg-[radial-gradient(55%_65%_at_55%_45%,rgb(199_243_107/0.25),transparent_70%)] lg:block" />
      <div className="reveal relative overflow-hidden rounded-[2rem] bg-brand-black p-6 text-white sm:p-10 lg:p-12">
        <span aria-hidden className="bg-dots-white absolute inset-0 hidden lg:block" />
        <span aria-hidden className="absolute inset-0 hidden bg-[radial-gradient(60%_75%_at_78%_40%,rgb(199_243_107/0.14),transparent_65%)] lg:block" />
        <span aria-hidden className="absolute top-8 right-10 hidden font-heading text-sm font-extrabold tracking-wide text-white/[0.08] lg:block">
          01
        </span>
        <div className="relative grid items-center gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
          <div>
            <span className="grid size-11 place-items-center rounded-2xl bg-brand-lime text-brand-black">
              <UtensilsIcon className="size-5" aria-hidden />
            </span>
            <h3 className="mt-5 text-2xl font-extrabold text-balance sm:text-3xl">Digital menu</h3>
            <p className="mt-2 max-w-sm text-pretty text-white/70">Search, categories, photos, featured items and clear sold-out labels.</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {["Search", "Categories", "Photos", "Sold-out labels"].map((c) => (
                <li key={c} className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/85">{c}</li>
              ))}
            </ul>
            <p className="mt-8 hidden text-xs font-semibold text-white/50 lg:block">Opens in any phone browser · nothing to download</p>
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
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-lime text-[0.5625rem] font-extrabold text-brand-black">CC</span>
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
    <div className={cn("reveal relative grid items-center gap-10 overflow-hidden rounded-[2rem] bg-white p-6 shadow-[0_20px_50px_rgb(17_17_17/0.06)] ring-1 ring-black/[0.06] sm:p-10 lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:p-12", className)}>
      <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(40%_60%_at_12%_8%,rgb(199_243_107/0.25),transparent_60%)]" />
      <span aria-hidden className="absolute top-6 right-8 hidden font-heading text-sm font-extrabold tracking-wide text-black/[0.07] lg:block">
        07
      </span>
      <LivePreviewVisual />
      <div>
        <span className="grid size-11 place-items-center rounded-2xl bg-brand-black text-brand-lime">
          <SmartphoneIcon className="size-5" aria-hidden />
        </span>
        <h3 className="mt-5 text-2xl font-extrabold text-balance sm:text-3xl">Live page preview</h3>
        <p className="mt-2 max-w-sm text-pretty text-muted-foreground">
          See exactly how your restaurant page looks on a smartphone while making changes. Preview instantly and test
          it with your QR code.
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
            <span className="grid size-9 place-items-center rounded-xl border-2 border-white bg-brand-lime text-[0.5625rem] font-extrabold">CC</span>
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
      background={<span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[26rem] bg-[radial-gradient(60%_80%_at_50%_0%,rgb(199_243_107/0.18),transparent_70%)]" />}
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
  { title: "Register your restaurant", body: "Your name, email and restaurant details. About two minutes. Your page goes live instantly with a 30-day free trial." },
  { title: "Set up your page", body: "Logo, cover, menu, hours, Wi-Fi and links, with a live phone preview as you go." },
  { title: "Place QR codes and NFC tags", body: "A code per table or counter. Print ready-made table cards, or write NFC tags." },
  { title: "Guests tap and go", body: "Menu, Wi-Fi, directions and private feedback, right in their browser." },
]

const FAQ = [
  { q: "Do guests need an app?", a: "No. Your page opens in any phone browser. Owners can optionally install the dashboard as an app." },
  { q: "Do I need special hardware?", a: "No. QR codes print on any printer. Any standard NFC sticker works, written with a free phone app." },
  { q: "Is feedback published?", a: "No. Comments go only to you. Your page can show your average guest rating once you have five ratings, and you can switch that off." },
  { q: "Do you filter who is asked for a Google review?", a: "Never. Every guest sees the same optional Google review link, whatever rating they gave." },
  { q: "Can my staff use it?", a: "Yes. Staff can mark menu items sold out and read feedback, and nothing else." },
]

export function HowItWorksSection() {
  return (
    <Section
      id="how-it-works"
      title="From sign-up to first scan in an afternoon."
      intro="No hardware to buy, nothing for guests to install, no training for your team."
      className="scroll-mt-16 bg-brand-lime"
    >
      <div className="grid gap-10 lg:grid-cols-2">
        <div className="relative">
          {/* Subtle lime glow behind the process; inset matches safe-px so it never overflows the viewport */}
          <span aria-hidden className="pointer-events-none absolute -inset-x-4 -inset-y-10 bg-[radial-gradient(55%_60%_at_35%_25%,rgb(199_243_107/0.22),transparent_70%)]" />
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
          <h3 className="mb-3 text-sm font-semibold tracking-wide text-muted-foreground uppercase">Questions owners ask</h3>
          <div className="space-y-2.5">
            {FAQ.map((f) => (
              <details key={f.q} className="group reveal relative overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.05]">
                <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] bg-brand-lime opacity-0 transition-opacity duration-300 group-open:opacity-100" />
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDownIcon className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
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
const INCLUDED = ["Your restaurant page", "Digital menu with photos", "Wi-Fi, location and hours", "Private guest feedback", "Print-ready QR table cards"]

export function PricingSection() {
  return (
    <Section
      id="pricing"
      title="Simple plans. No surprises."
      intro="Every plan includes the full guest page. Plans differ by branches, menu items, team members and QR/NFC codes."
      className="scroll-mt-16 bg-white"
    >
      <Suspense
        fallback={
          <div className="grid gap-5 md:grid-cols-2" aria-busy="true" aria-label="Loading plans">
            <Skeleton className="h-96 rounded-[2rem]" />
            <Skeleton className="h-96 rounded-[2rem]" />
          </div>
        }
      >
        <Plans />
      </Suspense>
      <p className="mt-6 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Billing today: after we approve your restaurant, we agree your plan and invoice you directly. Prices in PKR.
      </p>
    </Section>
  )
}

async function Plans() {
  const plans = await getPublicPlans()
  if (plans.length === 0) {
    return (
      <p className="rounded-3xl bg-background p-8 text-center text-muted-foreground ring-1 ring-black/[0.05]">
        Plans are being finalised.{" "}
        <a href="#contact" className="font-semibold text-foreground underline underline-offset-4">
          Contact us
        </a>{" "}
        for a quote.
      </p>
    )
  }
  const featured = plans.length > 1 ? plans[1]!.id : null
  return (
    <ul className={cn("grid gap-5", plans.length > 1 && "md:grid-cols-2", plans.length > 2 && "lg:grid-cols-3")}>
      {plans.map((p) => (
        <PlanCard key={p.id} plan={p} featured={p.id === featured} />
      ))}
    </ul>
  )
}

function PlanCard({ plan, featured }: { plan: PublicPlan; featured: boolean }) {
  const limits = [
    plan.limits.branches !== undefined ? `${plan.limits.branches} ${plan.limits.branches === 1 ? "branch" : "branches"}` : null,
    plan.limits.menu_items !== undefined ? `Up to ${plan.limits.menu_items} menu items` : null,
    plan.limits.team_members !== undefined ? `${plan.limits.team_members} team members` : null,
    plan.limits.access_points !== undefined ? `${plan.limits.access_points} QR/NFC codes` : null,
  ].filter(Boolean) as string[]
  return (
    <li
      className={cn(
        "reveal relative overflow-hidden rounded-[2rem] ring-1 transition-transform duration-300 hover:-translate-y-1",
        featured ? "bg-brand-black text-white ring-brand-black" : "bg-background ring-black/[0.06] hover:shadow-[0_12px_30px_rgb(17_17_17/0.08)]",
      )}
    >
      {/* Soft ambient lime glow behind the featured plan */}
      {featured ? (
        <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(65%_50%_at_50%_0%,rgb(199_243_107/0.16),transparent_70%)]" />
      ) : null}
      <div className="relative flex flex-1 flex-col p-7">
        <h3 className="text-xl font-bold">{plan.name}</h3>
        {plan.description ? <p className={cn("mt-1 text-sm", featured ? "text-white/70" : "text-muted-foreground")}>{plan.description}</p> : null}
        <p className="mt-6 flex items-baseline gap-1">
          <span className="font-heading text-4xl font-extrabold tracking-[-0.03em] tabular-nums">{formatMoney(plan.priceMinor)}</span>
          <span className={featured ? "text-white/70" : "text-muted-foreground"}>/ {PERIOD[plan.billingPeriod] ?? plan.billingPeriod}</span>
        </p>
        <ul className="mt-6 flex-1 space-y-2 text-sm">
          {[...limits, ...INCLUDED].map((line) => (
            <li key={line} className="flex items-start gap-2">
              <CheckIcon className={cn("mt-0.5 size-4 shrink-0", featured ? "text-brand-lime" : "text-success")} aria-hidden />
              {line}
            </li>
          ))}
        </ul>
        <Button
          asChild
          size="lg"
          variant={featured ? "default" : "outline"}
          className={cn("mt-8 h-12 rounded-full text-base", featured ? "bg-brand-lime text-brand-black hover:bg-brand-lime-strong" : "bg-white")}
        >
          <Link href="/register">Get started</Link>
        </Button>
      </div>
    </li>
  )
}

/* ---------------- About ---------------- */

const PRINCIPLES = [
  { icon: SmartphoneIcon, title: "Mobile first, always", body: "Light, fast pages that work on small screens and busy mobile networks." },
  { icon: ShieldCheckIcon, title: "Private by design", body: "No ads, no tracking cookies. Wi-Fi passwords encrypted. Comments never published." },
  { icon: StarIcon, title: "Honest reviews", body: "We never filter who gets asked for a Google review." },
  { icon: HeartHandshakeIcon, title: "Built for Pakistan", body: "PKR prices, WhatsApp, multiple branches: how restaurants here actually run." },
]

export function AboutSection() {
  return (
    <section id="about" aria-labelledby="about-title" className="safe-px scroll-mt-16 overflow-hidden py-16 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2 lg:gap-16">
        {/* Left: white editorial column */}
        <div className="reveal flex max-w-md flex-col justify-center">
          <p className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Why Mooko</p>
          <h2 id="about-title" className="mt-3 text-3xl font-extrabold text-balance sm:text-4xl">
            Hospitality, one tap away.
          </h2>
          <p className="mt-3 text-lg text-pretty text-muted-foreground">
            Guests shouldn&apos;t have to wave down a waiter for the Wi-Fi password or a menu. Mooko puts everything
            they reach for on one page, and gives restaurants a calm, honest way to hear from their guests.
          </p>
        </div>
        {/* Right: lime-tinted panel with slow abstract shapes */}
        <div className="relative overflow-hidden rounded-[2.5rem] bg-[#F3F8E4] p-8 ring-1 ring-brand-lime/30 sm:p-10 lg:p-12">
          <span aria-hidden className="absolute inset-0 bg-[repeating-linear-gradient(115deg,transparent_0_23px,rgb(17_17_17/0.03)_23px_24px)]" />
          <span aria-hidden className="float-slow absolute -top-10 -right-10 size-40 rounded-full border-2 border-brand-lime/40" />
          <span aria-hidden className="float-slow absolute -bottom-8 -left-8 size-24 rounded-full border border-black/10 [animation-delay:-5s]" />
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
        <div className="space-y-3">
          <a
            href={SUPPORT_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="pressable flex items-center gap-3 rounded-3xl bg-brand-black p-5 text-white"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-lime text-brand-black">
              <MessageCircleIcon className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block font-semibold">WhatsApp support</span>
              <span className="block text-sm text-white/70">{SUPPORT_WHATSAPP_DISPLAY}</span>
            </span>
          </a>
          <a href={`mailto:${SUPPORT_EMAIL}`} className="pressable flex items-center gap-3 rounded-3xl bg-background p-5 ring-1 ring-black/[0.05]">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white">
              <MailIcon className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block font-semibold">Email</span>
              <span className="block text-sm text-muted-foreground">{SUPPORT_EMAIL}</span>
            </span>
          </a>
          <Link href="/register" className="pressable flex items-center gap-3 rounded-3xl bg-background p-5 ring-1 ring-black/[0.05]">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white">
              <StoreIcon className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block font-semibold">Ready to start?</span>
              <span className="block text-sm text-muted-foreground">Register your restaurant</span>
            </span>
          </Link>
        </div>
        <ContactForm />
      </div>
    </Section>
  )
}
