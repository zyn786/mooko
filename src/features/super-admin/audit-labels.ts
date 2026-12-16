// Pure: turns audit action codes ("subscription.insert") into readable labels.

const OVERRIDES: Record<string, string> = {
  "admin.grant": "Admin access granted",
  "admin.revoke": "Admin access revoked",
  "access_point.create": "QR / NFC code created",
  "access_point.update": "QR / NFC code updated",
  "access_point.delete": "QR / NFC code removed",
  "branch.delete": "Branch removed",
  "restaurant.create": "Restaurant created by admin",
  "restaurant.register": "Restaurant registered",
  "restaurant.status_change": "Restaurant status changed",
  "member.invite": "Team member invited",
  "member.accept": "Team invite accepted",
  "member.deactivate": "Team member deactivated",
  "menu_item.availability": "Menu item availability changed",
  "payment.submit": "Payment submitted",
  "payment.insert": "Payment record created",
  "payment.update": "Payment record updated",
  "payment_verification.approve": "Payment approved",
  "payment_verification.reject": "Payment rejected",
  "subscription.trial_extended": "Trial extended",
  "subscription.admin_set": "Subscription changed by admin",
  "brand_page.update": "Mooko page edited",
  "event_delivery.replay": "Event delivery replayed",
  "member.pin_staff_add": "Counter staff added",
  "member.pin_staff_remove": "Counter staff removed",
  "member.pin_reset": "Counter staff PIN changed",
  "member.pin_unlock": "Counter staff unlocked",
  "member.pin_locked": "Counter staff locked (wrong PINs)",
  "device.register": "Counter device registered",
  "device.revoke": "Counter device removed",
}

const VERBS: Record<string, string> = {
  insert: "added",
  create: "created",
  save: "saved",
  update: "updated",
  delete: "removed",
  status_change: "status changed",
  submit: "submitted",
  approve: "approved",
  reject: "rejected",
  invite: "invited",
}

/** Area of an action, for icons and grouping. */
export function auditArea(action: string) {
  const subject = action.split(".")[0] ?? ""
  if (subject.startsWith("payment")) return "payment"
  if (subject.startsWith("menu")) return "menu"
  return subject
}

/** "changed: status, ends_at" style details → readable words. */
const FIELDS: Record<string, string> = {
  is_active: "active",
  is_published: "published",
  ends_at: "end date",
  trial_ends_at: "trial end",
  current_period_end: "paid until",
  reviewed_at: "review time",
  reviewed_by: "reviewer",
  price_minor: "price",
  price_yearly_minor: "yearly price",
}

export function auditFieldNames(fields: string[]) {
  return fields.map((f) => FIELDS[f] ?? f.replace(/_id$/, "").replace(/_/g, " "))
}

function words(s: string) {
  return s.replace(/_/g, " ").trim()
}

export function auditActionLabel(action: string): string {
  if (OVERRIDES[action]) return OVERRIDES[action]
  const dot = action.indexOf(".")
  if (dot <= 0) return words(action) || action
  const subject = words(action.slice(0, dot))
  const verb = action.slice(dot + 1)
  const label = `${subject} ${VERBS[verb] ?? words(verb)}`
  return label.charAt(0).toUpperCase() + label.slice(1)
}
