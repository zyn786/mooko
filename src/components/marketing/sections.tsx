import Link from "next/link"
import { Suspense } from "react"
import {
  BarChart3Icon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  GamepadIcon,
  HeartHandshakeIcon,
  MailIcon,
  MapPinIcon,
  MessageCircleIcon,
  MessageSquareHeartIcon,
  NfcIcon,
  PrinterIcon,
  QrCodeIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  StarIcon,
  StoreIcon,
  UsersIcon,
  UtensilsIcon,
  WifiIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP_DISPLAY, SUPPORT_WHATSAPP_URL } from "@/config/site"
import { ContactForm } from "@/features/marketing/contact-form"
import { getPublicPlans, type PublicPlan } from "@/features/marketing/queries"
import { formatMoney } from "@/lib/money"
import { Section } from "./blocks"

/* One-page site: every section has an id the header links to (/#features …). */

const CARD = "reveal rounded-3xl bg-white p-6 shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05]"

function IconBadge({ icon: Icon, dark = true }: { icon: LucideIcon; dark?: boolean }) {
  return (
    <span className={cn("grid size-11 place-items-center rounded-2xl", dark ? "bg-brand-black text-brand-lime" : "bg-brand-lime text-brand-black")}>
      <Icon className="size-5" aria-hidden />
    </span>
  )
}

/* ---------------- Features ---------------- */

const FEATURE_GROUPS: { title: string; items: { icon: LucideIcon; title: string; body: string }[] }[] = [
  {
    title: "For guests",
    items: [
      { icon: UtensilsIcon, title: "Digital menu", body: "Search, categories, photos, featured items and clear “sold out” labels." },
      { icon: WifiIcon, title: "Wi-Fi in one tap", body: "Network name and “Copy password”. Stored encrypted, shown only on request." },
      { icon: MapPinIcon, title: "Location & contact", body: "Directions in Google Maps, call and WhatsApp." },
      { icon: ClockIcon, title: "Opening hours", body: "Today's hours and an open/closed badge in your time zone." },
      { icon: MessageSquareHeartIcon, title: "Private feedback", body: "Ratings and comments only you can read." },
      { icon: GamepadIcon, title: "A little game", body: "Swipe right to play Stack while waiting. Optional." },
    ],
  },
  {
    title: "For owners & teams",
    items: [
      { icon: SmartphoneIcon, title: "Live preview", body: "See your page in a phone frame as you edit, with a QR to test it." },
      { icon: QrCodeIcon, title: "QR codes per table", body: "Separate codes per table or counter, so you see where scans come from." },
      { icon: PrinterIcon, title: "Print-ready cards", body: "Print table cards from the dashboard, two per A4 sheet." },
      { icon: NfcIcon, title: "NFC tags", body: "Write your link to NFC tags so guests can tap instead of scan." },
      { icon: BarChart3Icon, title: "Analytics", body: "Visits, scans, menu views and ratings, without tracking people." },
      { icon: UsersIcon, title: "Roles & branches", body: "Owners, managers and staff, across several locations." },
    ],
  },
]

export function FeaturesSection() {
  return (
    <Section
      id="features"
      title="Everything a table needs, nothing it doesn't."
      intro="Opens in any phone browser in about a second. Nothing for guests to download."
      className="scroll-mt-16 bg-white"
    >
      <div className="space-y-12">
        {FEATURE_GROUPS.map((g) => (
          <div key={g.title}>
            <h3 className="mb-4 text-sm font-semibold tracking-wide text-muted-foreground uppercase">{g.title}</h3>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.map(({ icon, title, body }) => (
                <li key={title} className="reveal flex gap-4 rounded-3xl bg-background p-5 ring-1 ring-black/[0.05]">
                  <IconBadge icon={icon} dark={false} />
                  <div>
                    <h4 className="font-bold">{title}</h4>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  )
}

/* ---------------- How it works ---------------- */

const STEPS = [
  { title: "Register your restaurant", body: "Your name, email and restaurant details. About two minutes. We review every restaurant before it goes live." },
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
      className="scroll-mt-16"
    >
      <div className="grid gap-10 lg:grid-cols-2">
        <ol className="space-y-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="reveal flex gap-4 rounded-3xl bg-white p-5 ring-1 ring-black/[0.05]">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-black font-heading font-bold text-brand-lime">
                {i + 1}
              </span>
              <div>
                <h3 className="font-bold">{s.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div>
          <h3 className="mb-3 text-sm font-semibold tracking-wide text-muted-foreground uppercase">Questions owners ask</h3>
          <div className="space-y-2.5">
            {FAQ.map((f) => (
              <details key={f.q} className="group reveal rounded-2xl bg-white ring-1 ring-black/[0.05]">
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
    <li className={cn("reveal flex flex-col rounded-[2rem] p-7 ring-1", featured ? "bg-brand-black text-white ring-brand-black" : "bg-background ring-black/[0.06]")}>
      <h3 className="text-xl font-bold">{plan.name}</h3>
      {plan.description ? <p className={cn("mt-1 text-sm", featured ? "text-white/70" : "text-muted-foreground")}>{plan.description}</p> : null}
      <p className="mt-6 flex items-baseline gap-1">
        <span className="font-heading text-4xl font-extrabold tracking-[-0.03em] tabular-nums">{formatMoney(plan.priceMinor)}</span>
        <span className={featured ? "text-white/70" : "text-muted-foreground"}>/ {PERIOD[plan.billingPeriod] ?? plan.billingPeriod}</span>
      </p>
      <ul className="mt-6 space-y-2 text-sm">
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
    <Section
      id="about"
      title="Hospitality, one tap away."
      intro="Guests shouldn't have to wave down a waiter for the Wi-Fi password or a menu. Mooko puts everything they reach for on one page, and gives restaurants a calm, honest way to hear from their guests."
      className="scroll-mt-16"
    >
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PRINCIPLES.map(({ icon, title, body }) => (
          <li key={title} className={CARD}>
            <IconBadge icon={icon} />
            <h3 className="mt-4 font-bold">{title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
          </li>
        ))}
      </ul>
    </Section>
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
