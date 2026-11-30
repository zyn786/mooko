import type { Metadata } from "next"
import { MailIcon } from "lucide-react"
import { SiteFooter, SiteHeader } from "@/components/marketing/site-header"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = {
  title: "Contact",
  description: "Get Mooko for your café or restaurant.",
}

const CONTACT_EMAIL = "hello@mooko.app"

export default function ContactPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="safe-px">
        <section className="mx-auto max-w-2xl py-14 sm:py-20">
          <h1 className="text-3xl font-extrabold sm:text-5xl">Let&apos;s get your restaurant on Mooko</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Tell us about your café or restaurant and we&apos;ll set up your profile, menu and QR/NFC
            stands. Existing customers can reach support at the same address.
          </p>
          <Button asChild size="lg" className="mt-8 h-12 px-6 text-base">
            <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Mooko for my restaurant")}`}>
              <MailIcon aria-hidden />
              {CONTACT_EMAIL}
            </a>
          </Button>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
