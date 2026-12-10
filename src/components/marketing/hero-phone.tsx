import Image from "next/image"
import type { CSSProperties, ReactNode } from "react"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  CopyIcon,
  EyeIcon,
  MapPinIcon,
  MessageSquareTextIcon,
  PhoneIcon,
  SearchIcon,
  Share2Icon,
  StarIcon,
  UtensilsIcon,
  WifiIcon,
} from "lucide-react"
import { cn } from "cn"
import { SocialIcon } from "@/features/public-page/components/social-icon"
import { SAMPLE, SAMPLE_DISHES, SAMPLE_PHOTOS, type SampleDish } from "./sample"
import "./hero-phone.css"

/**
 * Hero phone (aria-hidden, live-coded): the guest profile from /b/[slug] with the sample café,
 * at a 390px design width scaled by 0.805, plus the Wi-Fi sheet and the separate menu page for
 * the 16s loop in hero-phone.css. Markup and classes mirror src/app/b/[slug]/page.tsx and the
 * menu page; the real components need live restaurant data and server actions, so this is a
 * static copy. Keep it in step when the guest page changes.
 */
export function HeroPhone() {
  return (
    <div className="hp" aria-hidden>
      <div className="hp-frame">
        <div className="hp-screen">
          <div className="hp-canvas">
            <ForkSymbol />
            <Profile />
            <MenuPage />
            <div className="hp-scrim" />
            <WifiSheet />
            <div className="hp-toast">
              <CheckIcon className="size-4 text-brand-lime" strokeWidth={3} /> Password copied
            </div>
            <Intro />
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- Shared bits ---------------- */

/** One fork glyph for every photo-less tile (an SVG <use>, not a copy per tile). */
function ForkSymbol() {
  return (
    <svg width="0" height="0" className="absolute">
      <symbol
        id="hp-fork"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
      </symbol>
    </svg>
  )
}

function Photo({ src, className, sizes }: { src: string | null; className?: string; sizes: string }) {
  return (
    <span className={cn("relative grid place-items-center overflow-hidden bg-[#E4E7DC] text-black/30", className)}>
      {src ? (
        <Image src={src} alt="" fill sizes={sizes} className="object-cover" />
      ) : (
        <svg className="size-5">
          <use href="#hp-fork" />
        </svg>
      )}
    </span>
  )
}

const dishPhoto = (d: SampleDish) => d.photo ?? null

function PriceLine({ dish, size = "md" }: { dish: SampleDish; size?: "md" | "sm" }) {
  return (
    <span className="flex flex-wrap items-baseline gap-x-2">
      <span
        className={cn(
          "font-heading font-bold tabular-nums",
          size === "md" ? "text-[15px]" : "text-[14px]",
          dish.soldOut && "text-[#6B6B6B] line-through",
        )}
      >
        <span className="text-[11px] font-semibold tracking-wide text-[#6B6B6B]">PKR</span> {dish.price}
      </span>
      {dish.was ? <s className="text-[12px] font-medium text-[#6B6B6B] tabular-nums">{dish.was}</s> : null}
      {dish.off ? (
        <span className="rounded-full bg-brand-lime px-2 text-[12px] leading-5 font-semibold tabular-nums">−{dish.off}%</span>
      ) : null}
    </span>
  )
}

/* ---------------- Intro ---------------- */

function Intro() {
  let n = 0
  return (
    <div className="hp-intro">
      {/* The moment Mooko is about: a guest taps the table card and the café's page opens. */}
      <span className="hp-intro-card">
        <svg className="hp-intro-waves" viewBox="0 0 24 24" aria-hidden>
          <path d="M8.5 18.5a5 5 0 0 1 7 0" />
          <path d="M5 14.5a10 10 0 0 1 14 0" />
          <path d="M1.5 10.5a15 15 0 0 1 21 0" />
        </svg>
        <span className="block font-heading text-[13px] font-bold tracking-[-0.01em]">{SAMPLE.name}</span>
        <svg className="mx-auto mt-2.5 size-[78px]" viewBox="0 0 21 21" shapeRendering="crispEdges" aria-hidden>
          <path
            fill="#111"
            d="M0 0h7v7H0zM14 0h7v7h-7zM0 14h7v7H0zM9 0h2v2H9zM9 3h3v2H9zM8 6h2v3H8zM11 7h2v2h-2zM14 9h2v2h-2zM17 8h3v2h-3zM9 10h3v2H9zM0 9h3v2H0zM4 8h3v2H4zM13 12h2v3h-2zM16 12h3v2h-3zM9 14h2v3H9zM12 16h3v2h-3zM16 15h2v3h-2zM19 16h2v2h-2zM9 18h2v3H9zM13 19h3v2h-3zM18 19h3v2h-3z"
          />
          <path fill="#fff" d="M1 1h5v5H1zM15 1h5v5h-5zM1 15h5v5H1z" />
          <path fill="#111" d="M2 2h3v3H2zM16 2h3v3h-3zM2 16h3v3H2z" />
        </svg>
        <span className="mt-2 block font-heading text-[17px] font-extrabold tracking-[-0.02em]">Table 4</span>
        <span className="block text-[11px] font-medium text-black/55">Tap or scan</span>
        {/* A fingertip taps the card; the waves answer. */}
        <span className="hp-intro-tap" />
      </span>
      <span className="mt-5 text-[12px] font-bold tracking-[0.16em] text-black/55 uppercase">Welcome to</span>
      <span className="hp-intro-name">
        {["Lantern Lane", "Café"].map((line) => (
          <span key={line} className="hp-word">
            {[...line].map((ch, i) => (
              <span key={i} className="hp-letter" style={{ "--i": n++ } as CSSProperties}>
                {ch === " " ? " " : ch}
              </span>
            ))}
          </span>
        ))}
      </span>
      {/* "Opening" bar: fills while the page loads behind the curtain. */}
      <span className="mt-3 block h-1.5 w-24 overflow-hidden rounded-full bg-black/15">
        <span className="hp-intro-fill block h-full w-full rounded-full bg-brand-black" />
      </span>
    </div>
  )
}

/* ---------------- Profile page ---------------- */

const DOCK: { icon: ReactNode; label: string; hint: string; wifi?: boolean }[] = [
  { icon: <WifiIcon />, label: "Wi-Fi", hint: SAMPLE.wifi, wifi: true },
  { icon: <MapPinIcon />, label: "Map", hint: SAMPLE.city },
  { icon: <MessageSquareTextIcon />, label: "Feedback", hint: "Private" },
  { icon: <StarIcon />, label: "Reviews", hint: "Google" },
]

function Profile() {
  const featured = [SAMPLE_DISHES[2]!, SAMPLE_DISHES[5]!]
  return (
    <div className="hp-profile">
      <div className="space-y-4 px-5 pt-4">
        {/* Dark identity card */}
        <div className="overflow-hidden rounded-3xl rounded-t-[36px] bg-brand-black bg-[radial-gradient(120%_60%_at_50%_100%,#1c1c1c_0%,#111111_65%)] text-white shadow-[0_18px_40px_-20px_rgb(0_0_0/0.6)] ring-1 ring-white/10">
          <div className="relative h-48 overflow-hidden bg-brand-black">
            <div className="hp-cover absolute inset-0 [mask-image:linear-gradient(to_bottom,#000_0%,#000_45%,rgb(0_0_0/0.75)_62%,rgb(0_0_0/0.35)_80%,transparent_100%)]">
              {SAMPLE_PHOTOS.cover ? (
                <Image src={SAMPLE_PHOTOS.cover} alt="" fill sizes="314px" className="object-cover" />
              ) : (
                <div className="size-full bg-[radial-gradient(circle_at_15%_85%,#c7f36b_0,transparent_45%),radial-gradient(circle_at_88%_15%,#9fd13f_0,transparent_40%),linear-gradient(140deg,#3a3d36,#111)]" />
              )}
            </div>
            {/* Same scrims as the real page: bottom fade into the card, top one behind the pills. */}
            <div className="absolute inset-x-0 bottom-0 h-28 bg-[linear-gradient(to_top,rgb(17_17_17/0.55)_0%,rgb(17_17_17/0.2)_55%,transparent_100%)]" />
            <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/50 to-transparent" />
            <div className="absolute inset-x-3 top-3 flex items-center justify-between">
              <span className="inline-flex h-9 items-center gap-2 rounded-full bg-black/65 px-3.5 text-[13px] font-semibold ring-1 ring-white/20">
                <span className="hp-live" /> Open until {SAMPLE.closes}
              </span>
              <span className="grid size-11 place-items-center rounded-full bg-black/65 text-brand-lime ring-1 ring-white/20">
                <Share2Icon className="size-[18px]" />
              </span>
            </div>
          </div>
          <div className="relative -mt-9 flex flex-col gap-3.5 px-4 pb-4">
            <div className="flex items-end gap-3.5">
              <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-white ring-[3px] ring-brand-black">
                <Image src={SAMPLE_PHOTOS.logo} alt="" fill sizes="64px" className="object-cover" />
              </span>
              <span className="min-w-0 flex-1 pb-0.5">
                <span className="block font-heading text-[26px] leading-[1.1] font-bold tracking-[-0.025em]">{SAMPLE.name}</span>
                <span className="mt-1 block text-[13px] leading-none font-medium text-white/65">
                  {SAMPLE.category} · {SAMPLE.city}
                </span>
              </span>
            </div>
            <p className="text-[13px] leading-[1.5] text-white/75">{SAMPLE.description}</p>
            <div className="flex gap-1.5 border-t border-white/10 pt-3.5">
              {(["whatsapp", "instagram", "facebook", "tiktok"] as const).map((p) => (
                <span
                  key={p}
                  className="grid h-11 flex-1 place-items-center rounded-xl bg-white/[0.07] text-white/85 ring-1 ring-white/[0.12]"
                >
                  <SocialIcon platform={p} size={18} className="size-[18px]" />
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* "Explore the menu" lime card (MenuHero) */}
        <div className="hp-menu-card relative rounded-2xl bg-linear-to-b from-[#D6FA66] to-brand-lime ring-1 ring-black/10 ring-inset">
          <span className="block px-4 pt-3 text-[11px] leading-none font-bold tracking-[0.1em] text-brand-black/60 uppercase">
            Good afternoon <span className="mx-0.5">·</span> Lunch time
          </span>
          <span className="flex min-h-[60px] items-center justify-between gap-3 px-4 pt-2.5 pb-3.5">
            <span className="flex min-w-0 items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-black text-brand-lime">
                <UtensilsIcon className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-heading text-lg leading-tight font-bold">Explore the menu</span>
                <span className="mt-0.5 block text-[13px] leading-tight font-medium text-brand-black/65">6 dishes · 3 categories</span>
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="flex -space-x-2.5">
                <Photo
                  src={SAMPLE_DISHES[0]!.photo ?? null}
                  sizes="32px"
                  className="size-8 rounded-full border-2 border-brand-lime [&_svg]:size-3.5"
                />
                <Photo
                  src={SAMPLE_DISHES[5]!.photo ?? null}
                  sizes="32px"
                  className="size-8 rounded-full border-2 border-brand-lime [&_svg]:size-3.5"
                />
                <span className="grid h-8 min-w-8 place-items-center rounded-full border-2 border-brand-lime bg-brand-black px-1.5 text-[11px] leading-none font-bold text-brand-lime tabular-nums">
                  +4
                </span>
              </span>
              <ArrowRightIcon className="size-5" />
            </span>
          </span>
          <span className="hp-tap hp-tap-menu" />
        </div>

        {/* Quick actions dock */}
        <div className="flex justify-center rounded-2xl border border-[#E7E7E3] bg-white px-1 py-3.5">
          {DOCK.map((d) => (
            <span
              key={d.label}
              className={cn(
                "relative flex max-w-[25%] min-w-0 flex-1 basis-0 flex-col items-center gap-1.5 rounded-xl px-0.5 py-0.5 text-center",
                d.wifi && "hp-wifi-slot",
              )}
            >
              <span className="grid size-12 place-items-center rounded-2xl bg-brand-black text-brand-lime [&_svg]:size-5">{d.icon}</span>
              <span className="flex w-full min-w-0 flex-col gap-0.5">
                <span className="truncate text-[13px] leading-tight font-semibold tracking-tight">{d.label}</span>
                <span className="truncate text-[11px] leading-tight text-[#6B6B6B]">{d.hint}</span>
              </span>
              {d.wifi ? <span className="hp-tap hp-tap-wifi !top-6" /> : null}
            </span>
          ))}
        </div>

        {/* Featured menu */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-heading text-[17px] font-bold tracking-[-0.015em]">Featured menu</span>
            <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#6B6B6B]">
              See all <ArrowRightIcon className="size-4" />
            </span>
          </div>
          <div className="-mr-5 flex gap-3 overflow-hidden">
            {featured.map((d) => (
              <span key={d.name} className="flex w-[78%] shrink-0 flex-col overflow-hidden rounded-2xl border border-[#E7E7E3] bg-white">
                <Photo src={dishPhoto(d)} sizes="240px" className="h-32 w-full [&_svg]:size-6" />
                <span className="flex flex-col gap-2 p-3.5">
                  <span className="min-w-0">
                    <span className="block truncate font-heading text-[17px] leading-snug font-semibold">{d.name}</span>
                    <span className="mt-1 line-clamp-1 text-[13px] text-[#6B6B6B]">{d.note}</span>
                  </span>
                  <span className="flex items-center justify-between gap-3 border-t border-[#E7E7E3] pt-2.5">
                    <PriceLine dish={d} size="sm" />
                    <span className="text-[12px] text-[#6B6B6B]">{d.category}</span>
                  </span>
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-2.5 px-5">
        <InfoRow icon={<ClockIcon />} title="Opening hours" summary={`Today ${SAMPLE.hours}`} />
        <InfoRow icon={<PhoneIcon />} title="Contact" summary="Phone · Email · Website" />
      </div>
      <p className="mt-6 flex items-center justify-center gap-1.5 text-[12px] text-[#6B6B6B]">
        Powered by <span className="font-heading text-[14px] font-extrabold tracking-[-0.04em] text-brand-black">MOOKO</span>
      </p>
    </div>
  )
}

function InfoRow({ icon, title, summary }: { icon: ReactNode; title: string; summary: string }) {
  return (
    <span className="flex min-h-14 items-center gap-3 rounded-2xl border border-[#E7E7E3] bg-white px-4 py-2">
      <span className="shrink-0 text-[#6B6B6B] [&_svg]:size-5">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">{title}</span>
        <span className="block truncate text-[13px] text-[#6B6B6B]">{summary}</span>
      </span>
      <ChevronDownIcon className="size-5 text-[#6B6B6B]" />
    </span>
  )
}

/* ---------------- Wi-Fi sheet ---------------- */

function WifiSheet() {
  return (
    <div className="hp-sheet">
      <span className="mx-auto block h-1 w-9 rounded-full bg-black/15" />
      <div className="mt-5 flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-2xl bg-brand-black text-brand-lime">
          <WifiIcon className="size-5" />
        </span>
        <span>
          <span className="block font-heading text-[20px] font-bold tracking-[-0.02em]">Guest Wi-Fi</span>
          <span className="block text-[13px] text-[#6B6B6B]">Connect without asking the staff</span>
        </span>
      </div>
      <div className="mt-5 divide-y divide-[#E7E7E3] rounded-2xl border border-[#E7E7E3]">
        <span className="flex items-center justify-between px-4 py-3">
          <span className="text-[13px] text-[#6B6B6B]">Network</span>
          <span className="text-[15px] font-semibold">{SAMPLE.wifi}</span>
        </span>
        <span className="flex items-center justify-between px-4 py-3">
          <span className="text-[13px] text-[#6B6B6B]">Password</span>
          <span className="flex items-center gap-2 text-[15px] font-semibold tracking-[0.2em]">
            ••••••••••
            <EyeIcon className="size-4 text-[#6B6B6B]" />
          </span>
        </span>
      </div>
      <span className="hp-copy mt-4 flex h-[52px] items-center justify-center gap-2 rounded-full bg-brand-black text-[16px] font-semibold text-white">
        <CopyIcon className="size-4" /> Copy password
      </span>
    </div>
  )
}

/* ---------------- Menu page ---------------- */

/**
 * Mirrors the public menu page on phones (menu-browser.tsx): dark header, search, category chips,
 * then one white grouped card per category with text left, photo right and inset hairlines.
 */
function MenuPage() {
  return (
    <div className="hp-menu">
      <div className="relative z-10">
        <div className="bg-brand-black px-5 pt-5 pb-4 text-white">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 ring-1 ring-white/15">
              <ArrowLeftIcon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-heading text-[18px] leading-tight font-bold tracking-[-0.02em]">{SAMPLE.name}</span>
              <span className="block text-[13px] text-white/60">Menu · 6 dishes</span>
            </span>
            <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-brand-lime px-2.5 text-[12px] font-semibold text-brand-black">
              <span className="size-1.5 rounded-full bg-brand-black" /> Open now
            </span>
          </div>
          <span className="mt-4 flex h-11 items-center gap-2.5 rounded-xl bg-white/[0.08] px-3.5 text-[14px] text-white/55 ring-1 ring-white/10">
            <SearchIcon className="size-4" /> Search dishes
          </span>
        </div>
        <div className="flex gap-1.5 overflow-hidden border-b border-[#E7E7E3] bg-white/95 px-5 py-2.5">
          {["All", ...SAMPLE.categories].map((c, i) => (
            <span
              key={c}
              className={cn(
                "inline-flex h-9 shrink-0 items-center rounded-full px-4 text-[13px] font-semibold",
                i === 0 ? "bg-brand-black text-brand-lime" : "bg-[#F0F0ED] text-[#111]",
              )}
            >
              {c}
            </span>
          ))}
        </div>
      </div>
      <div className="hp-menu-list space-y-5 px-4 pt-4 pb-8">
        {/* Featured carousel, as on the real menu page */}
        <div>
          <span className="block px-1 font-heading text-[19px] font-bold tracking-[-0.02em]">Featured</span>
          <div className="-mr-4 mt-2 flex gap-3 overflow-hidden">
            {[SAMPLE_DISHES[2]!, SAMPLE_DISHES[4]!, SAMPLE_DISHES[5]!].map((d) => (
              <span key={d.name} className="flex w-[62%] shrink-0 flex-col overflow-hidden rounded-2xl border border-[#E7E7E3] bg-white">
                <Photo src={dishPhoto(d)} sizes="220px" className="h-28 w-full" />
                <span className="flex flex-col gap-1.5 p-3">
                  <span className="truncate font-heading text-[16px] font-semibold">{d.name}</span>
                  <PriceLine dish={d} size="sm" />
                </span>
              </span>
            ))}
          </div>
        </div>
        {SAMPLE.categories.map((cat) => {
          const dishes = SAMPLE_DISHES.filter((d) => d.category === cat)
          return (
            <div key={cat}>
              <span className="flex items-baseline justify-between px-1">
                <span className="font-heading text-[19px] font-bold tracking-[-0.02em]">{cat}</span>
                <span className="text-[12px] text-[#6B6B6B] tabular-nums">{dishes.length}</span>
              </span>
              <div className="mt-2 overflow-hidden rounded-2xl border border-[#E7E7E3] bg-white">
                {dishes.map((d, i) => (
                  <span key={d.name} className="relative flex min-h-24 items-start gap-3 px-4 py-2.5">
                    {i > 0 ? <span className="absolute top-0 right-0 left-4 h-px bg-[#E7E7E3]" /> : null}
                    <span className={cn("flex min-w-0 flex-1 flex-col gap-1 self-stretch", d.soldOut && "opacity-55")}>
                      <span className="truncate font-heading text-[17px] leading-snug font-semibold">{d.name}</span>
                      <span className="line-clamp-2 text-[13px] leading-snug text-[#6B6B6B]">{d.note}</span>
                      <span className="mt-auto flex items-center gap-2 pt-1">
                        <PriceLine dish={d} />
                        {d.soldOut ? (
                          <span className="rounded-full bg-brand-black px-2.5 py-0.5 text-[12px] font-semibold text-white">Sold out</span>
                        ) : null}
                      </span>
                    </span>
                    <Photo
                      src={dishPhoto(d)}
                      sizes="76px"
                      className={cn("size-[76px] shrink-0 rounded-xl", d.soldOut && "opacity-55 grayscale")}
                    />
                  </span>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
