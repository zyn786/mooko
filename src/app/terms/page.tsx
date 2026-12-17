import { LegalPage, LegalSection, type LegalSectionLink } from "@/components/marketing/legal-page"

export { termsMetadata as metadata } from "@/lib/seo/pages"

const SECTIONS = [
  { id: "accounts", title: "Accounts and approval" },
  { id: "content", title: "Your content" },
  { id: "feedback", title: "Guest feedback and reviews" },
  { id: "billing", title: "Plans and billing" },
  { id: "availability", title: "Availability" },
] satisfies LegalSectionLink[]

const [accounts, content, feedback, billing, availability] = SECTIONS

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="1 December 2026"
      lead="These terms apply when you use Mooko, either as a restaurant or as a guest visiting a restaurant page."
      summary={[
        "You own your menu, photos and other content.",
        "You keep your prices, allergens and other details accurate.",
        "Guest feedback is private to you. Never pressure or filter guests to change public reviews.",
        "Billing is handled manually for now. We tell you before anything changes.",
      ]}
      sections={SECTIONS}
      contactLabel="Questions about these terms?"
      related={{ href: "/privacy", label: "Read our Privacy Policy" }}
    >
      <LegalSection {...accounts}>
        <ul>
          <li>You must give accurate information and keep access to your email address.</li>
          <li>
            New restaurants are reviewed before their page goes live. We may decline or suspend a restaurant that breaks these
            terms.
          </li>
          <li>You are responsible for what your team does in your dashboard.</li>
        </ul>
      </LegalSection>

      <LegalSection {...content}>
        <ul>
          <li>You own your menu, photos and other content. You let us host and show it to provide the service.</li>
          <li>Prices, menu items, allergens, opening hours and Wi-Fi details are your responsibility. Keep them accurate.</li>
          <li>Don&apos;t upload anything you don&apos;t have the right to use, or anything unlawful or misleading.</li>
        </ul>
      </LegalSection>

      <LegalSection {...feedback}>
        <ul>
          <li>Guest feedback is private to the restaurant. Use guests&apos; contact details only to reply to them.</li>
          <li>
            You must not pressure, reward or filter guests to change public reviews. Mooko offers every guest the same optional
            Google review link, whatever their rating.
          </li>
        </ul>
      </LegalSection>

      <LegalSection {...billing}>
        <p>
          Plans and prices are agreed with Mooko. Billing is handled manually for now; we&apos;ll tell you before anything
          changes.
        </p>
      </LegalSection>

      <LegalSection {...availability}>
        <p>
          We work hard to keep Mooko running, but we can&apos;t promise it will always be available or error-free. To the extent
          the law allows, our liability is limited to the fees you paid us in the previous three months.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
