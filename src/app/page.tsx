import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRightIcon, NfcIcon } from "lucide-react"
import { CtaBand, MarketingShell, PhoneIllustration } from "@/components/marketing/blocks"
import {
  AboutSection,
  ContactSection,
  FeaturesSection,
  HowItWorksSection,
  PricingSection,
} from "@/components/marketing/sections"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = {
  title: { absolute: "Mooko · One tap. Everything connected." },
  description:
    "A beautiful page for your café or restaurant behind one QR code or NFC tap: digital menu, Wi-Fi, location, Google reviews and private feedback. No app download.",
}

/** One-page site: the header links scroll to these sections. */
export default function HomePage() {
  return (
    <MarketingShell>
      <section className="safe-px overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="rise inline-flex items-center gap-2 rounded-full bg-brand-lime px-3 py-1 text-sm font-semibold text-brand-black">
              <NfcIcon className="size-4" aria-hidden /> QR + NFC for cafés and restaurants
            </p>
            <h1 className="rise mt-6 text-5xl leading-[1.02] font-extrabold tracking-[-0.035em] text-balance sm:text-7xl [--i:1]">
              One tap. Everything connected.
            </h1>
            <p className="rise mt-6 max-w-xl text-lg text-pretty text-muted-foreground [--i:2]">
              Mooko gives your restaurant one beautiful page with your menu, Wi-Fi, location, Google reviews and private
              feedback, behind a single QR code or NFC tap. No app download.
            </p>
            <div className="rise mt-8 flex flex-col gap-3 sm:flex-row [--i:3]">
              <Button asChild size="lg" className="group h-12 rounded-full px-7 text-base">
                <Link href="/register">
                  Register your restaurant{" "}
                  <ArrowRightIcon className="transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 rounded-full bg-white px-7 text-base">
                <a href="#how-it-works">See how it works</a>
              </Button>
            </div>
            <p className="rise mt-4 text-sm text-muted-foreground [--i:4]">
              Register in two minutes · We review every restaurant before it goes live.
            </p>
          </div>
          <div className="pop [--i:2]">
            <PhoneIllustration />
          </div>
        </div>
      </section>
      <FeaturesSection />
      <HowItWorksSection />
      <PricingSection />
      <AboutSection />
      <ContactSection />

      <div className="pt-16 sm:pt-24">
        <CtaBand />
      </div>
    </MarketingShell>
  )
}