/**
 * Bot trap. Hidden from people and assistive tech; bots that fill every input reveal themselves.
 *
 * The name is deliberately meaningless: a field called "website" or "url" gets filled by browser
 * autofill and password managers (they ignore autocomplete="off"), which silently flagged real
 * people as bots. The data-* attributes opt out of 1Password, LastPass, Bitwarden and Dashlane.
 */
export const HONEYPOT_FIELD = "mk_trap_7f3"

export function Honeypot() {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
      <label>
        Leave this empty
        <input
          type="text"
          name={HONEYPOT_FIELD}
          tabIndex={-1}
          autoComplete="off"
          data-1p-ignore=""
          data-lpignore="true"
          data-bwignore=""
          data-form-type="other"
        />
      </label>
    </div>
  )
}
