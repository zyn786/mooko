import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { TAGLINE } from "@/config/site"
import { MobileSiteMenu } from "./mobile-site-menu"
import { SectionNav } from "./section-nav"

/**
 * Header (editorial.css `.ed-header`): sticky, canvas at 96%, 1px hairline. Section links on the
 * home page, Pricing is its own page, Contact opens the contact panel (ContactSheet, via the
 * #contact hash) on any page. <1180px: links move into the menu sheet; ≤640px: Sign in hides.
 * The bar shows 4 section links (UX audit Step 1); FAQ and Updates stay in the menu sheet and footer.
 */
export const SITE_LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#features", label: "Features" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
  { href: "#updates", label: "Updates" },
  { href: "#contact", label: "Contact" },
] as const

const HEADER_LINKS = SITE_LINKS.filter((l) => l.label !== "FAQ" && l.label !== "Updates")

export function SiteHeader() {
  return (
    <header className="ed-header safe-pt sticky top-0 z-40">
      {/* Logo left, nav pill centred, actions right. */}
      <div className="ed-wrap grid h-[68px] grid-cols-[1fr_auto] items-center gap-4 max-[359px]:gap-2 min-[1180px]:grid-cols-[1fr_auto_1fr]">
        <Link href="/" aria-label="Mooko home" className="pressable relative hit-target justify-self-start">
          {/* Static logo: the animated one draws its rings in, so they can be missing ("M   KO"). */}
          <Logo still className="max-w-none text-[26px]" />
        </Link>
        <SectionNav links={HEADER_LINKS.map((l) => ({ ...l }))} />
        <div className="flex items-center justify-self-end gap-1.5">
          <Link
            href="/login"
            className="ed-navlink inline-flex h-10 items-center rounded-full px-3.5 text-[14px] font-semibold whitespace-nowrap text-foreground/75 hover:bg-black/5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring max-sm:hidden"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="ed-navlink group inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-black pr-2 pl-4 max-[359px]:pl-3 text-[14px] font-semibold whitespace-nowrap text-white hover:bg-brand-black/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Get started
            <span
              aria-hidden
              className="grid size-7 place-items-center rounded-full bg-brand-lime text-brand-black transition-transform duration-300 group-hover:translate-x-0.5"
            >
              <ArrowRightIcon className="size-3.5" strokeWidth={2.5} />
            </span>
          </Link>
          <MobileSiteMenu links={SITE_LINKS.map((l) => ({ ...l }))} />
        </div>
      </div>
    </header>
  )
}

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Product",
    links: [
      { href: "/#how-it-works", label: "How it works" },
      { href: "/#features", label: "Guest page" },
      { href: "/#dashboard", label: "Owner dashboard" },
      { href: "/pricing", label: "Pricing" },
      { href: "/install", label: "Add to home screen (optional)" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/#faq", label: "FAQ" },
      { href: "#updates", label: "Updates" },
      { href: "#contact", label: "Contact" },
      { href: "/register", label: "Register your restaurant" },
      { href: "/login", label: "Restaurant sign in" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/terms", label: "Terms of Service" },
    ],
  },
]

const FOOTER_LINK =
  "ed-navlink inline-flex min-h-11 items-center rounded-md text-[15px] text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export function SiteFooter() {
  return (
    <footer className="ed-footer mt-auto overflow-hidden border-t border-black/[0.08] bg-white">
      <div className="ed-wrap grid gap-10 pt-16 pb-10 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <div className="space-y-3">
          <Logo still />
          <p className="max-w-xs text-[15px] text-muted-foreground">{TAGLINE}</p>
        </div>
        {COLUMNS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <p className="text-[14px] font-semibold">{c.title}</p>
            <ul className="mt-3">
              {c.links.map((l) => (
                <li key={l.href}>
                  {/* Plain <a> for "#contact" so the hashchange opens the contact panel. */}
                  {l.href.startsWith("#") ? (
                    <a href={l.href} className={FOOTER_LINK}>
                      {l.label}
                    </a>
                  ) : (
                    <Link href={l.href} className={FOOTER_LINK}>
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="ed-wrap">
        <p className="border-t border-black/[0.08] py-6 text-[13px] text-muted-foreground">
          © Mooko · Made for cafés and restaurants in Pakistan.
        </p>
      </div>
      {/* The static logo, very large, as the closing signature: edge to edge at every width, bottom
          half cropped by the footer edge (styles: .ed-foot-logo in editorial.css). */}
      <div aria-hidden className="ed-foot-logo">
        <Logo still className="block h-auto" />
      </div>
    </footer>
  )
}
