import Link from "next/link"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { SUPPORT_WHATSAPP_DISPLAY, SUPPORT_WHATSAPP_URL } from "@/config/site"
import { MobileSiteMenu } from "./mobile-site-menu"
import { SectionNav } from "./section-nav"

/** One-page site: each link scrolls to a section of the home page. */
export const SITE_LINKS = [
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/#about", label: "About" },
  { href: "/#contact", label: "Contact" },
] as const

export function SiteHeader() {
  return (
    <header className="safe-px safe-pt sticky top-0 z-40 border-b border-black/5 bg-background/80 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:backdrop-blur-xl before:backdrop-saturate-150 before:content-['']">
      <div className="mx-auto flex min-h-16 max-w-[70rem] flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2">
        <Link href="/" aria-label="Mooko home" className="pressable relative hit-target">
          <Logo />
        </Link>
        <SectionNav links={SITE_LINKS.map((l) => ({ ...l }))} />
        <div className="flex min-w-0 items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="hidden min-h-10 sm:inline-flex">
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild size="sm" className="min-h-10 shrink rounded-full px-4">
            <Link href="/register">Get started</Link>
          </Button>
          <MobileSiteMenu links={SITE_LINKS.map((l) => ({ ...l }))} />
        </div>
      </div>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="safe-px safe-pb mt-auto border-t border-black/5 bg-white">
      <div className="mx-auto grid max-w-[70rem] gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">
            One tap. Everything connected: menu, Wi-Fi, location and private feedback.
          </p>
          <a
            href={SUPPORT_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:underline"
          >
            WhatsApp support: {SUPPORT_WHATSAPP_DISPLAY}
          </a>
        </div>
        <FooterColumn
          title="Product"
          links={[
            { href: "/#features", label: "Features" },
            { href: "/#how-it-works", label: "How it works" },
            { href: "/pricing", label: "Pricing" },
            { href: "/install", label: "Install the app" },
          ]}
        />
        <FooterColumn
          title="Company"
          links={[
            { href: "/#about", label: "About" },
            { href: "/#contact", label: "Contact" },
            { href: "/register", label: "Register your restaurant" },
            { href: "/login", label: "Restaurant sign in" },
          ]}
        />
        <FooterColumn
          title="Legal"
          links={[
            { href: "/privacy", label: "Privacy Policy" },
            { href: "/terms", label: "Terms of Service" },
          ]}
        />
      </div>
      <div className="mx-auto max-w-[70rem] border-t border-black/5 py-6 text-xs text-muted-foreground">
        © Mooko · Made for cafés and restaurants in Pakistan.
      </div>
    </footer>
  )
}

function FooterColumn({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <nav aria-label={title}>
      <p className="text-sm font-semibold">{title}</p>
      <ul className="mt-3 space-y-1">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
