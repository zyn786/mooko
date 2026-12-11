import { MarketingShell } from "@/components/marketing/blocks"
import {
  Closing,
  Faq,
  Founder,
  GuestPage,
  Hero,
  HowItWorks,
  OwnerDashboard,
  Pricing,
  PrivateFeedback,
  Ticker,
  WhyMooko,
} from "@/components/marketing/home"
import { OffscreenPause } from "@/components/marketing/offscreen-pause"
import { SiteIntro } from "@/components/marketing/site-intro"
import { StickyCta } from "@/components/marketing/sticky-cta"
import { StandaloneRedirect } from "@/components/pwa/standalone-redirect"
import { SITE_URL } from "@/config/site"

export { homeMetadata as metadata } from "@/lib/seo/pages"

/** One-page site, "Direction B: editorial" (owner brief 2026-12-10). See docs/WEBSITE.md. */
export default function HomePage() {
  return (
    <MarketingShell after={<StickyCta />}>
      {/* Canonical with the trailing slash, https://www.mooko.app/. Not via metadata.alternates:
          Next turns a root canonical into the bare origin. React hoists this <link> into <head>. */}
      <link rel="canonical" href={`${SITE_URL}/`} />
      <StandaloneRedirect />
      <SiteIntro />
      <OffscreenPause />
      <Hero />
      <Ticker />
      <Founder />
      <WhyMooko />
      <HowItWorks />
      <GuestPage />
      <PrivateFeedback />
      <OwnerDashboard />
      <Pricing />
      <Faq />
      <Closing />
    </MarketingShell>
  )
}
