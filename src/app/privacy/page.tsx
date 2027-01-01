import { SUPPORT_EMAIL } from "@/config/site"
import { LegalPage, LegalSection, type LegalSectionLink } from "@/components/marketing/legal-page"
import { isAnalyticsEnabled } from "@/lib/engines/analytics"
import { isCustomersEnabled } from "@/lib/engines/identity"
import { isLoyaltyEnabled } from "@/lib/engines/loyalty"
import { isOrdersEnabled } from "@/lib/engines/order"
import { isBroadcastsEnabled, isNotificationsEnabled } from "@/lib/engines/notification"
import { isMenuImportConfigured } from "@/lib/menu-import"
import { isAiPicksEnabled } from "@/features/menu/ai-enabled"

export { privacyMetadata as metadata } from "@/lib/seo/pages"

const CONTACT = SUPPORT_EMAIL

export default function PrivacyPage() {
  // The customer-profile parts describe a V2 feature and appear only while it is switched on.
  const profiles = isCustomersEnabled()
  const loyalty = isLoyaltyEnabled()
  const menuScan = isMenuImportConfigured()
  const aiPicks = isAiPicksEnabled()
  const push = profiles && isNotificationsEnabled()
  const visits = profiles && isAnalyticsEnabled()
  const orders = profiles && isOrdersEnabled()
  const broadcasts = profiles && isBroadcastsEnabled()
  const processors = [
    "database and sign-in hosting (Supabase)",
    "image hosting (Cloudinary)",
    "website hosting (Vercel)",
    "email delivery (Resend)",
    ...(profiles ? ["WhatsApp messages you send to confirm your number (Meta)"] : []),
    ...(menuScan ? ["reading printed menus that restaurant owners choose to scan (DeepSeek, in China)"] : []),
    ...(aiPicks ? ["suggesting dishes when a guest types a wish (DeepSeek, in China)"] : []),
    ...(push
      ? ["delivering notifications to your browser (your browser maker's push service, such as Google, Apple or Mozilla)"]
      : []),
  ]
  const guests = { id: "guests", title: "Guests visiting a restaurant page" }
  const profileSection = {
    id: "customer-profiles",
    title: "Guests with a Mooko profile",
  }
  const owners = { id: "owners", title: "Restaurant owners and teams" }
  const processorSection = {
    id: "processors",
    title: "Who processes data for us",
  }
  const retention = { id: "retention", title: "How long we keep data" }
  const choices = { id: "your-choices", title: "Your choices" }
  const sections: LegalSectionLink[] = [
    guests,
    ...(profiles ? [profileSection] : []),
    owners,
    processorSection,
    retention,
    choices,
  ]

  return (
    <LegalPage
      title="Privacy Policy"
      updated="1 January 2027"
      lead="Mooko gives restaurants a page with their menu, Wi-Fi, location and a private feedback form. This policy explains what we collect and why."
      summary={[
        "We don't sell personal data and we don't show ads.",
        "Guests don't need an account to see a restaurant's page.",
        "Feedback goes only to that restaurant. Comments are never published.",
        ...(profiles ? ["A Mooko profile is optional, and you can delete it yourself at any time."] : []),
        "You can ask us for a copy of your data, or to correct or delete it.",
      ]}
      sections={sections}
      contactLabel="Questions about your data?"
      related={{ href: "/terms", label: "Read our Terms of Service" }}
    >
      <LegalSection {...guests}>
        <ul>
          <li>
            You don&apos;t need an account. We set no advertising or tracking cookies.
            {profiles ? " A longer-lasting cookie is set only if you choose to create a Mooko profile (below)." : null}
          </li>
          <li>
            When you ask for the Wi-Fi password or send feedback, we set one cookie with a random number, to stop spam. It lasts an
            hour, holds nothing about you and isn&apos;t used to count or follow visits.
          </li>
          <li>
            To count visits, we store an anonymous daily code made from your network address and browser, scrambled with a secret
            key. It can&apos;t be turned back into your address and changes every day.
          </li>
          <li>
            If you send feedback, the restaurant receives your ratings, comment and photo and, only if you add them, your name and phone number, so it can follow up with
            you. The restaurant&apos;s owners and managers can download this to their own records. Comments are never published.
          </li>
          <li>
            Your star rating may count toward the average rating shown on the restaurant&apos;s Mooko page. Only the average and
            the number of ratings are shown.
          </li>
          <li>Wi-Fi passwords are stored encrypted and shown only when you ask for them.</li>
          {aiPicks ? (
            <li>
              If you type what you feel like in &ldquo;Help me choose&rdquo;, an AI service, DeepSeek, picks dishes for you. It gets
              your words and the menu, not who or where you are. DeepSeek stores data in China and may use it to improve its AI,
              so please leave out personal details. Mooko doesn&apos;t keep what you type. You can also choose by tapping, without
              AI.
            </li>
          ) : null}
        </ul>
      </LegalSection>

      {profiles ? (
        <LegalSection {...profileSection}>
          <p>
            A profile is optional. Nothing below is stored unless you create one.
            {orders
              ? " Ordering from a table also creates one, with no name, number or email, so the restaurant can show you your order and give its loyalty stamp."
              : null}
          </p>
          <ul>
            <li>
              One cookie on your browser, so we recognise you next time. It holds a random key, not your details, and lasts up to
              400 days.
            </li>
            <li>The name, email and birthday you enter. For your birthday we keep only the day and month, never the year.</li>
            <li>
              Your WhatsApp number, if you confirm it. You confirm it by sending a code to Mooko&apos;s WhatsApp number; we read
              only the sender and the code, don&apos;t keep the message, and never message you back. If you hide your number
              with a WhatsApp username, we keep the ID WhatsApp gives us for you instead.
            </li>
            <li>
              If you confirm a number that already has a profile, for example from another phone, the two profiles are joined into
              one.
            </li>
            <li>
              Restaurants can&apos;t see your profile. If you agree to hear from a restaurant, that choice is recorded for that
              restaurant only, and you can withdraw it.
            </li>
            {loyalty ? (
              <li>
                Loyalty cards you get: for each restaurant, your stamps, rewards and when each was added or used. Staff see only
                your card&apos;s stamps and rewards when you show its code, never your name or number. Cards are separate per
                restaurant; stamps can&apos;t be moved between them.
              </li>
            ) : null}
            {visits ? (
              <li>
                The days you open a restaurant&apos;s page, menu or your card there, and when you were first and last there. The
                restaurant sees only totals (how many guests, how many were new or came back, busiest hours), never who.
              </li>
            ) : null}
            {orders ? (
              <li>
                Orders you place from a table: the restaurant, branch and table, what you ordered, your notes, the total and its
                progress (sent, preparing, served, paid or cancelled). Staff see the order and the table, never your profile. You
                pay at the counter; we never take payment details.
              </li>
            ) : null}
            {push ? (
              <li>
                If you turn on notifications, the address your browser gives us for delivering them. We use it to tell you about
                {orders ? " your order's progress," : null} stamps and rewards, and for offers and reminders only from restaurants
                you said yes to (at most 2 a week, never at night). Turning notifications off, or deleting your profile, removes
                it.
              </li>
            ) : null}
            {broadcasts ? (
              <li>
                Offers and news a restaurant sends (broadcasts) reach you only if you said yes to that restaurant: as
                notifications, or by email if you also ticked &ldquo;Offers by email&rdquo; and saved an email address. The
                restaurant picks a group, such as guests who visited recently or have a birthday this month; it sees only how many
                guests got the message, never who. Every message has a one-tap way to stop them. They count toward the same limit
                of 2 a week and never arrive at night.
              </li>
            ) : null}
            <li>
              You can delete your profile yourself on the profile page. Your details are erased at once on every browser you used.
              {loyalty || orders
                ? ` A restaurant's record of ${loyalty && orders ? "orders, stamps and rewards" : loyalty ? "stamps and rewards" : "orders"} stays, with no name or number attached.`
                : null}
            </li>
          </ul>
        </LegalSection>
      ) : null}

      <LegalSection {...owners}>
        <ul>
          <li>Your name and email, used to sign you in with one-time codes and to send service emails.</li>
          <li>Restaurant details you enter (profile, menu, branches, opening hours, photos).</li>
          <li>A record of important account actions (an audit log) to keep accounts secure.</li>
          <li>A sign-in cookie that keeps you logged in. It is required for the dashboard to work.</li>
        </ul>
      </LegalSection>

      <LegalSection {...processorSection}>
        <p>
          We use trusted providers to run Mooko: {processors.slice(0, -1).join(", ")} and {processors.at(-1)}. They process data
          to provide their service to us.{menuScan || aiPicks ? " DeepSeek may also use what it receives to improve its AI." : null}
        </p>
      </LegalSection>

      <LegalSection {...retention}>
        <p>
          Restaurant data is kept while the account is active. Guest feedback is kept for the restaurant until they delete it or
          close their account; copies a restaurant downloads are its own responsibility. Anonymous visit counts are kept for
          reporting.
          {profiles ? " A guest profile is kept until you delete it." : null}
        </p>
      </LegalSection>

      <LegalSection {...choices}>
        <p>
          You can ask us for a copy of your data, to correct it, or to delete it, by emailing{" "}
          <a href={`mailto:${CONTACT}`} className="font-medium underline underline-offset-4">
            {CONTACT}
          </a>
          . Guests can also ask the restaurant directly.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
