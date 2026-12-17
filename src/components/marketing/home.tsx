import Image from "next/image"
import Link from "next/link"
import type { ReactNode } from "react"
import {
  ArrowRightIcon,
  BarChart3Icon,
  CheckIcon,
  ClockIcon,
  LockIcon,
  MailIcon,
  MessageSquareTextIcon,
  MonitorSmartphoneIcon,
  NavigationIcon,
  NfcIcon,
  PhoneIcon,
  PlusIcon,
  QrCodeIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  StarIcon,
  UsersIcon,
  UtensilsIcon,
  WifiIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { FOUNDER, LIVE_DEMO_URL, SUPPORT_EMAIL, SUPPORT_WHATSAPP_DISPLAY, SUPPORT_WHATSAPP_URL } from "@/config/site"
import { qrSvg } from "@/lib/qr"
import { HeroPhone } from "./hero-phone"
import { FeaturePile } from "./feature-pile"
import { CopyWifiButton, HowSteps, MenuTabs } from "./home-client"
import { BrowserFrame, IconTile, Switch, type IconComponent } from "./product-ui"
import { WhatsAppIcon } from "./whatsapp-icon"
import { SAMPLE, SAMPLE_BARS, SAMPLE_DISHES, SAMPLE_KPIS, SAMPLE_PHOTOS, SOLD_OUT_DISH } from "./sample"
import { PlanCards } from "./sections"

/*
 * Home page, "Direction B: editorial" (owner brief 2026-12-10). Very large type against small
 * labels, hairlines, one accent colour. Styles: editorial.css (ed-*). Section order and
 * backgrounds: hero (canvas) → ticker (white) → founder (canvas) → why (white) → how (tint) →
 * guest page (canvas) → feedback (white) → dashboard (dark) → pricing (canvas) → FAQ (white) →
 * closing (lime).
 */

type Tone = "canvas" | "white" | "tint" | "dark" | "limebg"

function Section({ id, tone, className, children }: { id: string; tone: Tone; className?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("ed-sec", `ed-${tone}`, className)}>
      <div className="ed-wrap">{children}</div>
    </section>
  )
}

function Head({ id, label, title, lead, className }: { id: string; label: string; title: ReactNode; lead?: string; className?: string }) {
  return (
    <div className={cn("reveal-once", className)}>
      <p className="ed-label">{label}</p>
      <h2 id={`${id}-title`} className="ed-h2">
        {title}
      </h2>
      {lead ? <p className="ed-lead max-w-[560px]">{lead}</p> : null}
    </div>
  )
}

const delay = (s: number) => ({ "--d": `${s}s` }) as React.CSSProperties

/* ---------------- 2. Hero ---------------- */

export function Hero() {
  return (
    <section id="hero" aria-labelledby="hero-title" className="ed-canvas relative overflow-hidden">
      <div className="ed-wrap pt-10 pb-20 sm:pt-12 lg:pb-24">
        <div className="ed-hero-grid relative">
          <div className="ed-hero-text relative min-w-0">
            <p
              className="ed-up ed-hero-badge flex w-fit max-[360px]:text-xs max-[860px]:mx-auto items-center gap-2 rounded-full bg-brand-lime py-1.5 pr-3.5 pl-3 text-sm font-semibold text-brand-black"
              style={delay(0)}
            >
              <NfcIcon className="size-4" aria-hidden />
              QR + NFC for cafés and restaurants
            </p>
            <h1 id="hero-title" className="ed-h1">
              <span className="ed-h1-line ed-h1-line-nfc">
                <span style={delay(0.05)}>
                  One ta
                  {/* NFC waves sit above the "p" of "tap". */}
                  <span className="relative">
                    p
                    <svg aria-hidden className="ed-nfc" viewBox="0 0 24 24">
                      <path className="ed-nfc-arc" d="M8.5 18.5a5 5 0 0 1 7 0" style={{ "--w": 0 } as React.CSSProperties} />
                      <path className="ed-nfc-arc" d="M5 14.5a10 10 0 0 1 14 0" style={{ "--w": 1 } as React.CSSProperties} />
                      <path className="ed-nfc-arc" d="M1.5 10.5a15 15 0 0 1 21 0" style={{ "--w": 2 } as React.CSSProperties} />
                    </svg>
                  </span>
                  .
                </span>
              </span>
              <span className="ed-h1-line">
                <span style={delay(0.18)}>Everything</span>
              </span>
              <span className="ed-h1-line">
                <span style={delay(0.31)}>
                  <span className="ed-mark">connected.</span>
                </span>
              </span>
            </h1>
            {/* Feature tags straight under the headline (owner removed the lead line). */}
            <div className="ed-up mt-6" style={delay(0.2)}>
              <FeaturePile />
            </div>
            <div
              className="ed-up mt-8 flex flex-wrap items-center gap-3 max-[860px]:justify-center max-sm:flex-col max-sm:items-stretch max-sm:mt-7"
              style={delay(0.55)}
            >
              <Link href="/register" className="ed-pill ed-pill-lime ed-pill-lg">
                Start 30-day free trial <ArrowRightIcon className="size-[18px]" aria-hidden />
              </Link>
              {LIVE_DEMO_URL ? (
                <a href={LIVE_DEMO_URL} className="ed-pill ed-pill-outline ed-pill-lg">
                  Try the live demo
                </a>
              ) : null}
              <span className="text-[14px] font-medium text-[#6B6B6B] max-sm:text-center sm:ml-2">No credit card · Cancel anytime</span>
            </div>
          </div>
          <div className="ed-up relative isolate flex justify-center" style={delay(0.4)}>
            <span className="ed-glow" aria-hidden />
            <figure className="flex flex-col items-center">
              <div className="ed-phone-zoom">
                <HeroPhone />
              </div>
              {/* Honest caption: the real guest page layout, filled with the fictional sample café. */}
              <figcaption className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold shadow-[inset_0_0_0_1px_rgb(17_17_17/0.1)]">
                <span className="ed-pulse text-[#3FA34D]" aria-hidden />
                Real guest page preview
                <span className="font-normal text-[#6B6B6B]">· sample café</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------------- 3. Ticker ---------------- */

const TICKER = ["Menu", "Wi-Fi", "Directions", "Hours", "Google reviews", "Private feedback", "QR", "NFC"]

export function Ticker() {
  const group = (
    <span className="ed-ticker-group">
      {TICKER.map((w) => (
        <span key={w} className="contents">
          <span className="ed-ticker-word">{w}</span>
          <span className="ed-ticker-dot" />
        </span>
      ))}
    </span>
  )
  return (
    <div className="ed-ticker" aria-hidden>
      <div className="ed-ticker-track">
        {group}
        {group}
      </div>
    </div>
  )
}

/* ---------------- 4. Founder ---------------- */

export function Founder() {
  return (
    <Section id="founder" tone="canvas">
      <figure className="reveal-once">
        <h2 className="sr-only" id="founder-title">
          From the founder
        </h2>
        <svg viewBox="0 0 56 44" width="56" height="44" aria-hidden>
          <path
            d="M4 40V25.5C4 13.5 10 6 22 3l2.4 5.6C17.6 11 14.6 15 14.2 21H23v19H4Zm29 0V25.5C33 13.5 39 6 51 3l2.4 5.6C46.6 11 43.6 15 43.2 21H52v19H33Z"
            fill="#C7F36B"
            stroke="#111"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </svg>
        <blockquote className="ed-quote mt-6">
          <p>
            Sometimes, even asking for the Wi-Fi password feels uncomfortable; let alone telling a restaurant that something isn&apos;t
            right. That&apos;s why I created Mooko: to make every guest feel heard,{" "}
            <span className="ed-mark">without having to say a word.</span>
          </p>
        </blockquote>
        <figcaption className="mt-10 flex items-center gap-4">
          <span
            aria-hidden
            className="grid size-[52px] place-items-center rounded-2xl bg-brand-black font-heading text-[17px] font-extrabold text-brand-lime"
          >
            {FOUNDER.initials}
          </span>
          <span>
            <span className="block text-[16px] font-semibold">{FOUNDER.name}</span>
            <span className="block text-[14px] text-[#6B6B6B]">{FOUNDER.role}</span>
          </span>
        </figcaption>
      </figure>
    </Section>
  )
}

/* ---------------- 5. Why Mooko ---------------- */

const WHY: { title: string; sub: string; fix: string; icon: LucideIcon }[] = [
  { title: "Guests ask staff for the Wi-Fi.", sub: "Every table, every shift.", fix: "Wi-Fi in one tap", icon: WifiIcon },
  { title: "Unhappy guests stay quiet.", sub: "Then they tell the internet.", fix: "Private feedback, straight to you", icon: LockIcon },
  {
    title: "Printed menus go out of date.",
    sub: "Prices change, paper doesn't.",
    fix: "Update once, live everywhere",
    icon: RefreshCwIcon,
  },
]

export function WhyMooko() {
  return (
    <Section id="why" tone="white">
      <div className="ed-why-head">
        <Head id="why" label="Why Mooko" title="Small moments that cost you guests." className="max-w-[720px]" />
        <p className="reveal-once max-w-[340px] text-[17px] text-[#6B6B6B] min-[1200px]:text-right">
          Three things every café owner knows, and how Mooko fixes each.
        </p>
      </div>
      <ol className="mt-14">
        {WHY.map((w, i) => (
          <li key={w.title} className="ed-why-row reveal-once">
            <span className="ed-why-index text-[14px] font-semibold text-[#6B6B6B] tabular-nums" aria-hidden>
              0{i + 1}
            </span>
            <div className="min-w-0">
              <h3 className="ed-why-title">{w.title}</h3>
              <p className="ed-why-sub">{w.sub}</p>
            </div>
            <span className="ed-fix">
              <span className="ed-fix-icon" aria-hidden>
                <w.icon className="size-4" />
              </span>
              <span>
                <span className="sr-only">Mooko fix: </span>
                {w.fix}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </Section>
  )
}

/* ---------------- 6. How it works ---------------- */

const STEPS = [
  { title: "Register.", body: "Two minutes. Your page goes live with a 30‑day free trial.", time: "About 2 minutes" },
  { title: "Add your menu and details.", body: "Logo, dishes, opening hours, Wi-Fi and links.", time: "Under an hour" },
  { title: "Place your codes.", body: "Print QR table cards or write any NFC sticker.", time: "Print and place" },
]

export function HowItWorks() {
  const visuals = [<RegisterVisual key="r" />, <MenuEditorVisual key="m" />, <CodesVisual key="c" />]
  return (
    <Section id="how-it-works" tone="tint">
      <div className="ed-how">
        <div className="ed-how-aside">
          <Head
            id="how-it-works"
            label="How it works"
            title="Ready before the lunch rush."
            lead="No hardware to buy and nothing for guests to install. Three steps, one afternoon."
          />
          <HowSteps steps={STEPS} />
        </div>
        <div>
          {STEPS.map((s, i) => (
            <div key={s.title} className="ed-how-panel" data-how-panel={i}>
              <div className="ed-how-panel-head">
                <div className="flex items-center gap-4">
                  <span className="ed-disc ed-disc-on tabular-nums" aria-hidden>
                    {i + 1}
                  </span>
                  <span className="text-[12px] font-bold tracking-[0.12em] text-[#55604A] uppercase">Step {i + 1} of 3</span>
                </div>
                <h3 className="mt-4 font-heading text-[26px] leading-tight font-extrabold tracking-[-0.03em]">{s.title}</h3>
                <p className="mt-2 text-[16px] text-[#55604A]">{s.body}</p>
              </div>
              <div className="reveal-once ed-pop w-full max-w-[520px]" aria-hidden>
                {visuals[i]}
              </div>
              <span className="ed-time">
                <ClockIcon className="size-4" aria-hidden /> {s.time}
              </span>
            </div>
          ))}
        </div>
      </div>
    </Section>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <span className="block">
      <span className="block text-[13px] font-semibold">{label}</span>
      <span className="mt-1.5 flex h-11 items-center rounded-xl bg-white px-3.5 text-[15px] shadow-[inset_0_0_0_1px_#D4D4CE]">{value}</span>
    </span>
  )
}

function RegisterVisual() {
  return (
    <BrowserFrame url="mooko.app/register">
      <div className="space-y-4 p-6 max-sm:p-5">
        <p className="font-heading text-[22px] font-extrabold tracking-[-0.03em]">Register your restaurant</p>
        <Field label="Restaurant name" value={SAMPLE.name} />
        <Field label="City" value={SAMPLE.city} />
        <span className="flex h-12 items-center justify-center rounded-full bg-brand-black text-[15px] font-semibold text-white">
          Create my page
        </span>
        <span className="flex items-center gap-2.5 rounded-2xl bg-[#F3F8E4] p-3 text-[14px] font-semibold">
          <span className="rounded-full bg-brand-lime px-2.5 py-0.5 text-[12px] font-bold">Live</span>
          <span className="truncate">{SAMPLE.url}</span>
        </span>
      </div>
    </BrowserFrame>
  )
}

function MenuEditorVisual() {
  const rows = [SAMPLE_DISHES[0]!, SAMPLE_DISHES[2]!, SAMPLE_DISHES[3]!]
  return (
    <BrowserFrame url="mooko.app/dashboard/menu">
      <div className="p-6 max-sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="font-heading text-[22px] font-extrabold tracking-[-0.03em]">Menu</p>
          <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-black px-4 text-[14px] font-semibold text-white">
            <PlusIcon className="size-4" /> Add dish
          </span>
        </div>
        <div className="mt-4 flex gap-1.5 overflow-hidden">
          {SAMPLE.categories.map((c, i) => (
            <span
              key={c}
              className={cn(
                "inline-flex h-8 shrink-0 items-center rounded-full px-3 text-[13px] font-semibold",
                i === 0 ? "bg-brand-black text-brand-lime" : "bg-white shadow-[inset_0_0_0_1px_#E7E7E3]",
              )}
            >
              {c}
            </span>
          ))}
        </div>
        <ul className="mt-4 divide-y divide-black/[0.06] rounded-2xl shadow-[inset_0_0_0_1px_#E7E7E3]">
          {rows.map((d) => (
            <li key={d.name} className="flex items-center gap-3 px-3.5 py-3">
              <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#E4E7DC] text-black/35">
                {d.photo ? <Image src={d.photo} alt="" fill sizes="40px" className="object-cover" /> : <UtensilsIcon className="size-4" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold">{d.name}</span>
                <span className="block text-[12px] text-[#6B6B6B] tabular-nums">PKR {d.price}</span>
              </span>
              <span className="flex items-center gap-2 text-[12px] text-[#6B6B6B] max-[400px]:[&>span:first-child]:hidden">
                <span>Sold out</span>
                <Switch on={Boolean(d.soldOut)} />
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          {["Wi-Fi", "Opening hours", "WhatsApp"].map((t) => (
            <span key={t} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#F3F8E4] px-3 text-[13px] font-semibold">
              <CheckIcon className="size-3.5" strokeWidth={3} /> {t}
            </span>
          ))}
        </div>
      </div>
    </BrowserFrame>
  )
}

async function CodesVisual() {
  const svg = await qrSvg("https://mooko.app")
  return (
    <div className="flex items-center justify-center gap-6 py-6 max-sm:gap-4">
      <div className="w-[220px] -rotate-3 rounded-[22px] bg-white p-5 text-center shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_24px_48px_-24px_rgb(17_17_17/0.3)] max-sm:w-[180px] max-sm:p-4">
        <p className="font-heading text-[15px] font-extrabold tracking-[-0.02em]">{SAMPLE.name}</p>
        <span className="mx-auto mt-3 block size-[140px] max-sm:size-[112px] [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="mt-3 font-heading text-[20px] font-extrabold">Table 4</p>
        <p className="text-[12px] text-[#6B6B6B]">Scan for menu &amp; Wi-Fi</p>
      </div>
      <div className="grid size-[120px] shrink-0 place-items-center rounded-full bg-brand-lime text-center shadow-[0_0_0_1px_rgb(17_17_17/0.1)] max-sm:size-[96px]">
        <span>
          <NfcIcon className="mx-auto size-7" />
          <span className="mt-1 block text-[13px] font-bold">Tap here</span>
        </span>
      </div>
    </div>
  )
}

/* ---------------- 7. Guest page bento ---------------- */

function BentoHead({
  icon: Icon,
  title,
  body,
  tone = "light",
}: {
  icon: LucideIcon
  title: string
  body: string
  tone?: "light" | "dark" | "lime"
}) {
  return (
    <div className="flex items-start gap-4">
      {tone === "dark" ? (
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-lime text-brand-black">
          <Icon className="size-5" aria-hidden />
        </span>
      ) : (
        <IconTile icon={Icon} />
      )}
      <div className="min-w-0">
        <h3 className="ed-card-title">{title}</h3>
        <p className={cn("mt-2 text-[16px]", tone === "dark" ? "text-white/65" : tone === "lime" ? "text-[#33401A]" : "text-[#6B6B6B]")}>
          {body}
        </p>
      </div>
    </div>
  )
}

export function GuestPage() {
  return (
    <Section id="features" tone="canvas">
      <Head
        id="features"
        label="Guest page"
        title={
          <>
            Everything a guest <br className="max-sm:hidden" />
            reaches for.
          </>
        }
        lead="One page in their phone's browser. Nothing to install."
      />
      <div className="ed-bento mt-14">
        <div className="ed-b-menu reveal-once rounded-[28px] bg-brand-black p-7 text-white max-sm:rounded-[22px] max-sm:p-4">
          <BentoHead
            icon={UtensilsIcon}
            title="Digital menu"
            body="Search, categories, photos, discounts and sold-out labels."
            tone="dark"
          />
          <MenuTabs />
        </div>

        <div className="ed-b-wifi ed-lime-card ed-lift reveal-once rounded-[28px] p-7 max-sm:rounded-[22px] max-sm:p-5">
          <BentoHead icon={WifiIcon} title="Wi-Fi in one tap" body="No more asking staff for the password." tone="lime" />
          <div className="mt-6 rounded-2xl bg-white/55 p-4 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.7)]">
            <span className="block text-[13px] font-semibold text-[#33401A]">Network</span>
            <span className="block truncate text-[17px] font-semibold">{SAMPLE.wifi}</span>
            <span aria-hidden className="mt-2 block text-[15px] tracking-[0.25em] text-[#33401A]">
              ••••••••••
            </span>
            <CopyWifiButton />
          </div>
        </div>

        <div className="ed-b-dir ed-card ed-lift reveal-once p-7 max-sm:p-5">
          <BentoHead icon={NavigationIcon} title="Directions and contact" body="Maps, call or WhatsApp, one tap each." />
          <MiniMap />
          <p className="mt-4 font-semibold">{SAMPLE.name}</p>
          <p className="text-[15px] text-[#6B6B6B]">{SAMPLE.address}</p>
          <div aria-hidden className="mt-4 flex flex-wrap gap-2">
            <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-black px-4 text-[14px] font-semibold text-white">
              <NavigationIcon className="size-4" /> Maps
            </span>
            <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[14px] font-semibold shadow-[inset_0_0_0_1px_rgb(17_17_17/0.14)]">
              <PhoneIcon className="size-4" /> Call
            </span>
            <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[14px] font-semibold shadow-[inset_0_0_0_1px_rgb(17_17_17/0.14)]">
              <WhatsAppIcon className="size-4" /> WhatsApp
            </span>
          </div>
        </div>

        <div className="ed-b-hours ed-card ed-lift reveal-once flex flex-wrap items-center justify-between gap-6 p-7 max-sm:p-5">
          <BentoHead icon={ClockIcon} title="Opening hours" body="A live open or closed status, in your time zone." />
          <div aria-hidden className="flex flex-wrap items-center gap-4">
            <span className="inline-flex h-9 items-center gap-2 rounded-full bg-brand-lime px-3.5 text-[14px] font-semibold">
              <span className="ed-pulse text-brand-black" /> Open now
            </span>
            <span className="font-heading text-[clamp(24px,3vw,36px)] font-extrabold tracking-[-0.03em] tabular-nums">
              Today {SAMPLE.hours}
            </span>
          </div>
        </div>
      </div>
    </Section>
  )
}

function MiniMap() {
  return (
    <div aria-hidden className="relative mt-6 h-40 overflow-hidden rounded-2xl bg-[#ECEEE6]">
      <span className="absolute top-[38%] -left-4 h-3 w-[120%] -rotate-6 bg-white" />
      <span className="absolute top-0 left-[58%] h-full w-3 rotate-12 bg-white" />
      <span className="absolute top-[72%] -left-4 h-2 w-[120%] rotate-3 bg-white" />
      <span className="absolute top-0 left-[22%] h-full w-2 -rotate-6 bg-white" />
      <svg viewBox="0 0 300 160" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <path
          d="M30 140 C 70 120, 90 70, 150 72 S 230 60, 250 40"
          fill="none"
          stroke="#111"
          strokeWidth="2.5"
          strokeDasharray="2 7"
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute top-[16%] left-[78%] -translate-x-1/2">
        <span className="relative grid size-12 place-items-center overflow-hidden rounded-full bg-brand-black font-heading text-[13px] font-extrabold text-brand-lime shadow-[0_0_0_6px_rgb(199_243_107/0.6),0_0_0_3px_#fff]">
          <Image src={SAMPLE_PHOTOS.logo} alt="" fill sizes="48px" className="object-cover" />
        </span>
      </span>
      <span className="absolute bottom-[10%] left-[10%] size-3 rounded-full bg-brand-black ring-4 ring-white" />
    </div>
  )
}

/* ---------------- 8. Private feedback ---------------- */

export function PrivateFeedback() {
  return (
    <Section id="feedback" tone="white">
      <div className="ed-split ed-split-text-first">
        <div aria-hidden className="ed-card reveal-once p-6 max-sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="font-heading text-[18px] font-extrabold tracking-[-0.02em]">Feedback inbox</span>
            <span className="rounded-full bg-brand-lime px-2.5 py-1 text-[12px] font-bold">New</span>
          </div>
          <div className="mt-5 rounded-2xl bg-[#F7F7F5] p-5">
            <span className="flex gap-1">
              {[0, 1, 2, 3, 4].map((i) => (
                <StarIcon
                  key={i}
                  className={cn("size-5", i < 3 ? "fill-brand-black stroke-brand-black" : "fill-black/5 stroke-black/20")}
                />
              ))}
            </span>
            <span className="mt-3 flex flex-wrap gap-1.5">
              {["Service", "Space"].map((c) => (
                <span
                  key={c}
                  className="inline-flex h-8 items-center rounded-full bg-brand-black px-3 text-[13px] font-semibold text-brand-lime"
                >
                  {c}
                </span>
              ))}
            </span>
            <p className="mt-4 text-[15px] text-[#6B6B6B]">Guest name and phone number included</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <span className="flex h-11 items-center justify-center gap-2 rounded-full bg-brand-black text-[14px] font-semibold text-white">
                <WhatsAppIcon className="size-4" /> WhatsApp
              </span>
              <span className="flex h-11 items-center justify-center gap-2 rounded-full bg-white text-[14px] font-semibold shadow-[inset_0_0_0_1px_rgb(17_17_17/0.14)]">
                <PhoneIcon className="size-4" /> Call
              </span>
            </div>
          </div>
        </div>
        <div>
          <Head
            id="feedback"
            label="Private feedback"
            title="Hear it before the internet does."
            lead="Guests rate, pick what stood out and leave a note. Only your team reads it."
          />
          <ul className="reveal-once mt-10">
            {[
              ["Reply the same day.", "Each note includes the guest's name and number, for WhatsApp or a call."],
              ["Every guest sees your Google review button.", "Whatever they rated. We never filter who is asked."],
            ].map(([t, b]) => (
              <li key={t} className="border-t border-black/10 py-6 last:border-b">
                <h3 className="font-heading text-[22px] leading-tight font-extrabold tracking-[-0.025em] max-sm:text-[20px]">{t}</h3>
                <p className="mt-2 text-[16px] text-[#6B6B6B]">{b}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  )
}

/* ---------------- 9. Owner dashboard (the only dark section) ---------------- */

const FEATURES: { icon: LucideIcon; a: string; b: string; body: string }[] = [
  { icon: UtensilsIcon, a: "Menu", b: "editor", body: "Mark dishes sold out, hidden or featured in a tap." },
  { icon: QrCodeIcon, a: "QR & NFC", b: "codes", body: "One per table, counter or door. See which is scanned most." },
  { icon: MessageSquareTextIcon, a: "Feedback", b: "inbox", body: "Every note with the guest's name and number. Reply on WhatsApp." },
  { icon: BarChart3Icon, a: "Guest", b: "analytics", body: "Visitors, scans, menu views, Wi-Fi and review taps over 7, 30 or 90 days." },
  { icon: UsersIcon, a: "Team", b: "& branches", body: "Owners, managers and staff, each with the right access." },
  { icon: MonitorSmartphoneIcon, a: "Live", b: "preview", body: "See your guest page update as you edit." },
]

export function OwnerDashboard() {
  return (
    <Section id="dashboard" tone="dark">
      <Head
        id="dashboard"
        label="Owner dashboard"
        title="Run it from one calm dashboard."
        lead="See what guests use, update the menu, print codes and bring your team in."
      />

      <div aria-hidden className="reveal-once mt-14">
        <BrowserFrame url="mooko.app/dashboard/analytics" dark>
          <div className="p-6 max-sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-heading text-[22px] font-extrabold tracking-[-0.03em]">Analytics</span>
              <span className="flex rounded-full bg-[#1F1F1F] p-1 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]">
                {[7, 30, 90].map((d) => (
                  <span
                    key={d}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-[13px] font-semibold",
                      d === 30 ? "bg-white text-brand-black" : "text-white/60",
                    )}
                  >
                    {d} days
                  </span>
                ))}
              </span>
            </div>
            <div className="ed-kpis mt-5">
              {SAMPLE_KPIS.map((k) => (
                <div key={k.label} className="rounded-2xl bg-[#1F1F1F] p-4 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]">
                  <p className="truncate text-[13px] text-white/60">{k.label}</p>
                  <p className="ed-num mt-1 text-[30px] text-brand-lime max-sm:text-[24px]">{k.value}</p>
                </div>
              ))}
            </div>
            <div className="reveal-once mt-3 flex h-40 items-end gap-2.5 rounded-2xl bg-[#1F1F1F] p-4 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)] max-sm:h-28">
              {SAMPLE_BARS.map((h, i) => (
                <span
                  key={i}
                  className={cn("ed-bar", i === SAMPLE_BARS.length - 1 ? "bg-brand-lime" : "bg-white/15")}
                  style={{ height: `${h}%`, "--i": i } as React.CSSProperties}
                />
              ))}
            </div>
            <p className="mt-3 text-[12px] text-white/50">Sample data for a fictional café</p>
          </div>
        </BrowserFrame>
      </div>

      {/* Live sync strip */}
      <div className="reveal-once mt-5 rounded-[28px] bg-[#181818] p-6 shadow-[0_0_0_1px_rgb(255_255_255/0.08)] max-sm:rounded-[22px] max-sm:p-4">
        <div aria-hidden className="ed-sync">
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#1F1F1F] p-4 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]">
            <span className="min-w-0">
              <span className="block text-[12px] text-white/50">Dashboard</span>
              <span className="block truncate text-[15px] font-semibold">{SOLD_OUT_DISH.name}</span>
            </span>
            <span className="flex items-center gap-2 text-[13px] text-white/70">
              Sold out <Switch on />
            </span>
          </div>
          <ArrowRightIcon className="ed-sync-arrow size-5 text-brand-lime" />
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#F7F7F5] p-4 text-brand-black">
            <span className="min-w-0">
              <span className="block text-[12px] text-[#6B6B6B]">Guest page</span>
              <span className="block truncate text-[15px] font-semibold text-[#6B6B6B]">{SOLD_OUT_DISH.name}</span>
            </span>
            <span className="rounded-full bg-brand-black px-2.5 py-0.5 text-[12px] font-semibold text-white">Sold out</span>
          </div>
        </div>
        <p className="mt-4 text-[15px] text-white/65">Mark a dish sold out. Guests see it the next time the menu loads.</p>
      </div>

      <ul className="ed-feat mt-16">
        {FEATURES.map((f) => (
          <li key={f.a} className="reveal-once">
            <f.icon className="size-6 text-brand-lime" aria-hidden />
            <h3 className="ed-feat-title mt-5">
              {f.a} <br />
              {f.b}
            </h3>
            <p className="mt-3 max-w-[320px] text-[16px] text-white/65">{f.body}</p>
          </li>
        ))}
      </ul>
    </Section>
  )
}

/* ---------------- 10. Pricing ---------------- */

export function Pricing() {
  return (
    <Section id="pricing" tone="canvas">
      <Head
        id="pricing"
        label="Pricing"
        title="Simple plans in PKR."
        lead="Every plan starts with a 30‑day free trial. No setup fee, cancel anytime."
      />
      <div className="mt-14">
        <PlanCards />
      </div>
      <div className="ed-card reveal-once mt-10 flex flex-wrap items-center justify-between gap-6 p-8 max-sm:p-6">
        <div>
          <p className="font-heading text-[clamp(26px,3vw,34px)] leading-tight font-extrabold tracking-[-0.035em]">
            Try it free for 30 days.
          </p>
          <p className="mt-1 text-[15px] text-[#6B6B6B]">No credit card · Cancel anytime</p>
        </div>
        <div className="flex flex-wrap gap-3 max-sm:w-full max-sm:flex-col">
          <Link href="/register" className="ed-pill ed-pill-lime">
            Start free trial
          </Link>
          <a href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="ed-pill ed-pill-outline">
            <WhatsAppIcon className="size-[18px]" /> Ask on WhatsApp
          </a>
        </div>
      </div>
    </Section>
  )
}

/* ---------------- 11. FAQ ---------------- */

const FAQ = [
  { q: "Do guests need an app?", a: "No. Your page opens in any phone browser." },
  { q: "Do I need special hardware?", a: "No. QR codes print on any printer, and any standard NFC sticker works." },
  { q: "Is feedback published?", a: "No. It goes only to you. Every guest sees the same optional Google review button." },
  {
    q: "How do I pay?",
    a: "By bank transfer or mobile wallet, in PKR. Upload the receipt in Billing; we verify it, usually within one working day.",
  },
  {
    q: "What happens after the free trial?",
    a: "Choose a plan before the 30 days end to stay online. Late payments get a 7-day grace period.",
  },
  { q: "Can my staff use it?", a: "Yes. Staff can mark dishes sold out and read feedback, and nothing else." },
]

export function Faq() {
  return (
    <Section id="faq" tone="white">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <Head id="faq" label="FAQ" title="Questions owners ask." lead="Short answers. Anything else, ask us on WhatsApp." />
        <div className="ed-faq reveal-once border-b border-black/10">
          {FAQ.map((f) => (
            <details key={f.q} className="border-t border-black/10">
              <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-6 rounded-lg py-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-black">
                <span className="ed-faq-q">{f.q}</span>
                <span className="ed-toggle" aria-hidden />
              </summary>
              <p className="max-w-[600px] pr-16 pb-7 text-[17px] text-[#6B6B6B] max-sm:pr-0 max-sm:text-[16px]">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  )
}

/* ---------------- 12. Closing ---------------- */

export function Closing() {
  const cards: { icon: IconComponent; title: string; body: string; href?: string; external?: boolean }[] = [
    { icon: WhatsAppIcon, title: "Ask on WhatsApp", body: SUPPORT_WHATSAPP_DISPLAY, href: SUPPORT_WHATSAPP_URL, external: true },
    { icon: MailIcon, title: "Email us", body: SUPPORT_EMAIL, href: `mailto:${SUPPORT_EMAIL}` },
    { icon: ShieldCheckIcon, title: "No setup fee", body: "Cancel anytime" },
  ]
  return (
    <Section id="get-started" tone="limebg">
      <div className="reveal-once">
        <p className="ed-label">Get started</p>
        <h2 id="get-started-title" className="ed-close-h">
          Your guest page, live today.
        </h2>
        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Link href="/register" className="ed-pill ed-pill-black ed-pill-lg max-sm:w-full">
            Start free trial <ArrowRightIcon className="size-[18px]" aria-hidden />
          </Link>
          <p className="text-[17px] text-[#33401A]">30‑day free trial, no credit card. Questions first? Message us.</p>
        </div>
      </div>
      <ul className="mt-14 grid gap-3 border-t border-brand-black/20 pt-8 md:grid-cols-3">
        {cards.map((c) => {
          const body = (
            <>
              <IconTile icon={c.icon} />
              <span className="min-w-0">
                <span className="block font-semibold">{c.title}</span>
                <span className="block truncate text-[15px] text-[#33401A]">{c.body}</span>
              </span>
            </>
          )
          const cls = "flex min-h-[76px] items-center gap-4 rounded-[22px] bg-white/55 p-4"
          return (
            <li key={c.title}>
              {c.href ? (
                <a
                  href={c.href}
                  {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className={cn(
                    cls,
                    "ed-navlink hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-black",
                  )}
                >
                  {body}
                  {c.external ? <span className="sr-only">(opens WhatsApp)</span> : null}
                </a>
              ) : (
                <div className={cls}>{body}</div>
              )}
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
