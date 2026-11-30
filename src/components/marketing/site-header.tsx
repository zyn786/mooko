import Link from "next/link"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"

export function SiteHeader() {
  return (
    <header className="safe-px safe-pt">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between">
        <Link href="/" aria-label="Mooko home">
          <Logo />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link href="/contact">Contact</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/login">Sign in</Link>
          </Button>
        </nav>
      </div>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="safe-px safe-pb mt-auto border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>© Mooko. One tap. Everything connected.</p>
        <nav className="flex gap-4">
          <Link href="/install" className="hover:text-foreground">
            Install app
          </Link>
          <Link href="/contact" className="hover:text-foreground">
            Contact
          </Link>
        </nav>
      </div>
    </footer>
  )
}
