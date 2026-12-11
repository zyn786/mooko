import { SUPPORT_EMAIL } from "@/config/site"
import type { Metadata } from "next"
import { LegalPage } from "@/components/marketing/legal-page"

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The rules for using Mooko.",
  alternates: { canonical: "/terms" },
}

const CONTACT = SUPPORT_EMAIL

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="1 December 2026">
      <p>These terms apply when you use Mooko, either as a restaurant or as a guest visiting a restaurant page.</p>

      <h2>Accounts and approval</h2>
      <ul>
        <li>You must give accurate information and keep access to your email address.</li>
        <li>
          New restaurants are reviewed before their page goes live. We may decline or suspend a restaurant that breaks these
          terms.
        </li>
        <li>You are responsible for what your team does in your dashboard.</li>
      </ul>

      <h2>Your content</h2>
      <ul>
        <li>You own your menu, photos and other content. You let us host and show it to provide the service.</li>
        <li>Prices, menu items, allergens, opening hours and Wi-Fi details are your responsibility. Keep them accurate.</li>
        <li>Don&apos;t upload anything you don&apos;t have the right to use, or anything unlawful or misleading.</li>
      </ul>

      <h2>Guest feedback and reviews</h2>
      <ul>
        <li>Guest feedback is private to the restaurant. Use guests&apos; contact details only to reply to them.</li>
        <li>
          You must not pressure, reward or filter guests to change public reviews. Mooko offers every guest the same optional
          Google review link, whatever their rating.
        </li>
      </ul>

      <h2>Plans and billing</h2>
      <p>
        Plans and prices are agreed with Mooko. Billing is handled manually for now; we&apos;ll tell you before anything changes.
      </p>

      <h2>Availability</h2>
      <p>
        We work hard to keep Mooko running, but we can&apos;t promise it will always be available or error-free. To the extent the
        law allows, our liability is limited to the fees you paid us in the previous three months.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms:{" "}
        <a href={`mailto:${CONTACT}`} className="font-medium underline underline-offset-4">
          {CONTACT}
        </a>
        .
      </p>
    </LegalPage>
  )
}
