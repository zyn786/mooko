import { describe, expect, it } from "vitest"
import { teaserText, type CardSnapshot } from "@/features/loyalty/card-snapshot"
import { menuCountLine } from "@/features/menu/format"
import { statusLine, type OpeningHours } from "@/features/public-page/hours-core"
import { wifiQrText } from "@/features/public-page/wifi-qr"

describe("teaserText", () => {
  const offer = { headline: "After 8 visits: Free coffee", stampsRequired: 8, rewardLabel: "Free coffee" }
  const card = (c: Partial<CardSnapshot>): CardSnapshot => ({ stamps: 0, completedCount: 0, rewards: 0, verified: true, ...c })

  it("shows the offer without a card", () => {
    expect(teaserText(offer, null)).toEqual({ label: "Loyalty card", title: offer.headline, detail: "Collect 8 stamps" })
  })
  it("counts down to the reward", () => {
    expect(teaserText(offer, card({ stamps: 6 }))).toEqual({
      label: "Your stamp card",
      title: "2 more stamps: Free coffee",
      detail: "6 of 8 stamps",
    })
    expect(teaserText(offer, card({ stamps: 7 })).title).toBe("1 more stamp: Free coffee")
  })
  it("puts a waiting reward first", () => {
    expect(teaserText(offer, card({ stamps: 1, rewards: 1 })).title).toBe("You have a reward to use")
    expect(teaserText(offer, card({ rewards: 2 })).title).toBe("You have 2 rewards to use")
  })
  it("never shows more than a full card", () => {
    expect(teaserText(offer, card({ stamps: 9 }))).toMatchObject({ title: "Your card is full", detail: "8 of 8 stamps" })
  })
})

describe("statusLine near closing", () => {
  const TZ = "Asia/Karachi" // UTC+5
  const at = (hours: OpeningHours, iso: string) => statusLine(hours, TZ, new Date(iso))

  it("counts down only in the last 30 minutes", () => {
    const hours: OpeningHours = { mon: [["09:00", "22:00"]] }
    expect(at(hours, "2026-12-07T16:29:00Z")).toMatchObject({ soon: false, text: "Open until 10 PM" })
    expect(at(hours, "2026-12-07T16:30:00Z")).toMatchObject({ soon: true, text: "Closes in 30 min" })
    expect(at(hours, "2026-12-07T16:59:00Z")).toMatchObject({ soon: true, text: "Closes in 1 min" })
    expect(at(hours, "2026-12-07T17:00:00Z")).toMatchObject({ open: false, soon: false })
  })
  it("handles closing at and after midnight", () => {
    expect(at({ mon: [["18:00", "00:00"]] }, "2026-12-07T18:45:00Z")).toMatchObject({ soon: true, text: "Closes in 15 min" })
    const late: OpeningHours = { mon: [["18:00", "02:00"]] }
    expect(at(late, "2026-12-07T18:45:00Z")).toMatchObject({ soon: false, text: "Open until 2 AM" })
    expect(at(late, "2026-12-07T20:50:00Z")).toMatchObject({ soon: true, text: "Closes in 10 min" })
  })
  it("does not count down when the café carries on past midnight", () => {
    const allDay: OpeningHours = { mon: [["00:00", "23:59"]], tue: [["00:00", "23:59"]] }
    expect(at(allDay, "2026-12-07T18:50:00Z")).toMatchObject({ open: true, soon: false })
  })
})

describe("wifiQrText", () => {
  it("writes the network and password", () => {
    expect(wifiQrText({ ssid: "Cafe-Guest", security: "WPA", password: "coffee-1234" })).toBe(
      "WIFI:T:WPA;S:Cafe-Guest;P:coffee-1234;;",
    )
  })
  it("escapes characters with a meaning in the format", () => {
    expect(wifiQrText({ ssid: 'A;B,"C"', security: "WPA", password: "p:w\\d" })).toBe('WIFI:T:WPA;S:A\\;B\\,\\"C\\";P:p\\:w\\\\d;;')
  })
  it("leaves the password out of an open network", () => {
    expect(wifiQrText({ ssid: "Open", security: "nopass", password: null })).toBe("WIFI:T:nopass;S:Open;;")
  })
})

describe("menuCountLine", () => {
  it("handles singulars and a single category", () => {
    expect(menuCountLine(106, 17)).toBe("106 dishes · 17 categories")
    expect(menuCountLine(1, 1)).toBe("1 dish")
  })
})
