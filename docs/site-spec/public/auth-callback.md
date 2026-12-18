# Email-link sign-in callback (handler)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/auth/callback` | public | partial | 2026-12-18 | flag-independent | anonymous |

**Status:** partial

Evidence: **code** only (`src/app/auth/callback/route.ts`, branch `v2-milestones`). Status note: partial because the responses were not requested in the browser in this step; Step 10 records them with the other handlers.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Handler file | `src/app/auth/callback/route.ts` (GET only) | code |
| Who can call it | anyone holding an emailed sign-in link | code |
| Flags | none | code |
| Input | `code` (PKCE) or `token_hash` + `type` (one of email, magiclink, invite, recovery, signup, email_change); `next` (cleaned by `safeNextPath`, default `/dashboard`) | code `route.ts:7, 15-19` |
| Redirects out | signed in → `next` on the same origin; anything else → `/login?error=link` (`NextResponse.redirect`, status 307) | code `route.ts:31-38` |
| Metadata | not applicable (no HTML) | code |

## 2. Purpose and journey

Finish sign-in from the link in the sign-in email. Arrives from: the email built from `supabase/templates/magic_link.html`; registration links carry `next=/onboarding`. Exits: `next` or `/login?error=link`.

## 3. Layout

not applicable (redirect only)

## 4. Style

not applicable

## 5. Copy

not applicable (the failure message is shown by `/login`: "That sign-in link is invalid or has expired. Request a new code below.")

## 6. Controls

not applicable

## 7. Forms

not applicable

## 8. States

| State | What happens | Source |
|---|---|---|
| valid PKCE code | `exchangeCodeForSession(code)`, then pending invites activated, redirect to `next` | code `route.ts:24-26, 31-34` |
| valid token hash | `verifyOtp({ token_hash, type })`, same as above | code `route.ts:27-29` |
| expired, reused or wrong link; unknown `type`; no parameters | redirect to `/login?error=link` | code `route.ts:37` |

## 9. Data in

Query parameters only.

## 10. Data out and side effects

Sets the Supabase session cookies (`sb-<ref>-auth-token`); `activatePendingInvites` turns invited memberships active (`src/features/auth/invites.ts`). No email, no audit entry.

## 11. Roles

Anyone with a valid link. The session belongs to the account the link was issued for.

## 12. Accessibility

not applicable

## 13. Performance

Route handler on the server; one Supabase auth call.

## 14. Tests

`tests/unit/mailer.test.ts` (link format in the template), `tests/unit/navigation.test.ts` (`safeNextPath`). Not covered: the handler's own redirects.

## 15. Known issues and open questions

- The sign-in email template's link has no `next` parameter, so an emailed link always lands on `/dashboard`, while the typed code keeps the requested page (03-auth-and-roles.md).
- Browser responses not recorded in this step (see status note).
