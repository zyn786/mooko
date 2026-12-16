import { SUPPORT_EMAIL } from "@/config/site"
import { LegalPage } from "@/components/marketing/legal-page"
import { isAnalyticsEnabled } from "@/lib/engines/analytics"
import { isCustomersEnabled } from "@/lib/engines/identity"
import { isLoyaltyEnabled } from "@/lib/engines/loyalty"
import { isOrdersEnabled } from "@/lib/engines/order"
import { isBroadcastsEnabled, isNotificationsEnabled } from "@/lib/engines/notification"
import { isMenuImportConfigured } from "@/lib/menu-import"

export { privacyMetadata as metadata } from "@/lib/seo/pages"

const CONTACT = SUPPORT_EMAIL

export default function PrivacyPage() {
  // The customer-profile parts describe a V2 feature and appear only while it is switched on.
  const profiles = isCustomersEnabled()
  const loyalty = isLoyaltyEnabled()
  const menuScan = isMenuImportConfigured()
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
    ...(menuScan ? ["reading printed menus that restaurant owners choose to scan (Anthropic)"] : []),
    ...(push ? ["delivering notifications to your browser (your browser maker's push service, such as Google, Apple or Mozilla)"] : []),
  ]
  return (
    <LegalPage
      title="Privacy Policy"
      updated={orders || broadcasts ? "17 December 2026" : profiles || menuScan ? "16 December 2026" : "1 December 2026"}
    >
      <p>
        Mooko gives restaurants a page with their menu, Wi-Fi, location and a private feedback form. This policy explains what we
        collect and why. We don&apos;t sell personal data and we don&apos;t show ads.
      </p>

      <h2>Guests visiting a restaurant page</h2>
      <ul>
        <li>
          You don&apos;t need an account. We set no advertising or tracking cookies.
          {profiles ? " A cookie is set only if you choose to create a Mooko profile (below)." : null}
        </li>
        <li>
          To count visits, we store an anonymous daily code made from your network address and browser, scrambled with a secret
          key. It can&apos;t be turned back into your address and changes every day.
        </li>
        <li>
          If you send feedback, the restaurant receives your ratings, comment, name and phone number, so it can follow up with
          you. The restaurant&apos;s owners and managers can download this to their own records. Comments are never published.
        </li>
        <li>
          Your star rating may count toward the average rating shown on the restaurant&apos;s Mooko page. Only the average and the
          number of ratings are shown.
        </li>
        <li>Wi-Fi passwords are stored encrypted and shown only when you ask for them.</li>
      </ul>

      {profiles ? (
        <>
          <h2 id="customer-profiles">Guests with a Mooko profile</h2>
          <p>
            A profile is optional. Nothing below is stored unless you create one.
            {orders
              ? " Ordering from a table also creates one, with no name, number or email, so the restaurant can show you your order and give its loyalty stamp."
              : null}
          </p>
          <ul>
            <li>
              One cookie on your browser, so we recognise you next time. It holds a random key, not your details, and lasts up
              to 400 days.
            </li>
            <li>The name, email and birthday you enter. For your birthday we keep only the day and month, never the year.</li>
            <li>
              Your WhatsApp number, if you confirm it. You confirm it by sending a code to Mooko&apos;s WhatsApp number; we read
              only the sender&apos;s number and the code, don&apos;t keep the message, and never message you back.
            </li>
            <li>
              If you confirm a number that already has a profile, for example from another phone, the two profiles are joined
              into one.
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
                progress (sent, preparing, served, paid or cancelled). Staff see the order and the table, never your profile.
                You pay at the counter; we never take payment details.
              </li>
            ) : null}
            {push ? (
              <li>
                If you turn on notifications, the address your browser gives us for delivering them. We use it to tell you about
                {orders ? " your order's progress," : null} stamps and rewards, and for offers and reminders only from restaurants you said yes to (at most 2 a week, never at
                night). Turning notifications off, or deleting your profile, removes it.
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
              You can delete your profile yourself on the profile page. Your details are erased at once on every browser you
              used.
              {loyalty || orders
                ? ` A restaurant's record of ${loyalty && orders ? "orders, stamps and rewards" : loyalty ? "stamps and rewards" : "orders"} stays, with no name or number attached.`
                : null}
            </li>
          </ul>
        </>
      ) : null}

      <h2>Restaurant owners and teams</h2>
      <ul>
        <li>Your name and email, used to sign you in with one-time codes and to send service emails.</li>
        <li>Restaurant details you enter (profile, menu, branches, opening hours, photos).</li>
        <li>A record of important account actions (an audit log) to keep accounts secure.</li>
        <li>A sign-in cookie that keeps you logged in. It is required for the dashboard to work.</li>
      </ul>

      <h2>Who processes data for us</h2>
      <p>
        We use trusted providers to run Mooko: {processors.slice(0, -1).join(", ")} and {processors.at(-1)}.
        They process data only to provide their service to us.
      </p>

      <h2>How long we keep data</h2>
      <p>
        Restaurant data is kept while the account is active. Guest feedback is kept for the restaurant until they delete it or
        close their account; copies a restaurant downloads are its own responsibility. Anonymous visit counts are kept for
        reporting.{profiles ? " A guest profile is kept until you delete it." : null}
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
