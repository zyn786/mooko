import { SUPPORT_EMAIL } from "@/config/site"
import type { Metadata } from "next"
import { LegalPage } from "@/components/marketing/legal-page"

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What Mooko collects, why, and how we protect it.",
  alternates: { canonical: "/privacy" },
}

const CONTACT = SUPPORT_EMAIL

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="1 December 2026">
      <p>
        Mooko gives restaurants a page with their menu, Wi-Fi, location and a private feedback form. This policy explains what we
        collect and why. We don&apos;t sell personal data and we don&apos;t show ads.
      </p>

      <h2>Guests visiting a restaurant page</h2>
      <ul>
        <li>You don&apos;t need an account. We set no advertising or tracking cookies.</li>
        <li>
          To count visits, we store an anonymous daily code made from your network address and browser, scrambled with a secret
          key. It can&apos;t be turned back into your address and changes every day.
        </li>
        <li>
          If you send feedback, the restaurant receives your ratings and comment. Contact details are optional and only shared
          with the restaurant if you choose to add them. Comments are never published.
        </li>
        <li>
          Your star rating may count toward the average rating shown on the restaurant&apos;s Mooko page. Only the average and the
          number of ratings are shown.
        </li>
        <li>Wi-Fi passwords are stored encrypted and shown only when you ask for them.</li>
      </ul>

      <h2>Restaurant owners and teams</h2>
      <ul>
        <li>Your name and email, used to sign you in with one-time codes and to send service emails.</li>
        <li>Restaurant details you enter (profile, menu, branches, opening hours, photos).</li>
        <li>A record of important account actions (an audit log) to keep accounts secure.</li>
        <li>A sign-in cookie that keeps you logged in. It is required for the dashboard to work.</li>
      </ul>

      <h2>Who processes data for us</h2>
      <p>
        We use trusted providers to run Mooko: database and sign-in hosting (Supabase), image hosting (Cloudinary), website
        hosting (Vercel) and email delivery (Resend). They process data only to provide their service to us.
      </p>

      <h2>How long we keep data</h2>
      <p>
        Restaurant data is kept while the account is active. Guest feedback is kept for the restaurant until they delete it or
        close their account. Anonymous visit counts are kept for reporting.
      </p>

      <h2>Your choices</h2>
      <p>
        You can ask us for a copy of your data, to correct it, or to delete it, by emailing{" "}
        <a href={`mailto:${CONTACT}`} className="font-medium underline underline-offset-4">
          {CONTACT}
        </a>
        . Guests can also ask the restaurant directly.
      </p>
    </LegalPage>
  )
}
