import { describe, expect, it } from "vitest"
import { blendMoods, MOODS, stampMood } from "@/components/mascot/engine"
import { teaserText, type CardSnapshot } from "@/features/loyalty/card-snapshot"
import { menuCountLine } from "@/features/menu/format"
import { formatDayShort, greetingAt, statusLine, type OpeningHours } from "@/features/public-page/hours-core"
import { wifiQrText } from "@/features/public-page/wifi-qr"

describe("teaserText", () => {
  const offer = { stampsRequired: 8, rewardLabel: "Free Coffee" }
  const discount = { stampsRequired: 8, rewardLabel: "50% off a cake" }
  const card = (c: Partial<CardSnapshot>): CardSnapshot => ({
    stamps: 0,
    completedCount: 0,
    rewards: 0,
    verified: true,
    ...c,
  })

  it("shows the offer without a card", () => {
    expect(teaserText(offer, null)).toEqual({ title: "Collect 8 stamps, get your free Coffee", line: "Get my stamp card" })
    expect(teaserText(discount, null).title).toBe("Collect 8 stamps, get 50% off a cake")
  })
  it("counts down to the reward", () => {
    expect(teaserText(offer, card({ stamps: 6 }))).toEqual({ title: "2 more to your free Coffee", line: "6 of 8 stamps" })
    expect(teaserText(discount, card({ stamps: 7 })).title).toBe("1 more stamp: 50% off a cake")
  })
  it("puts a waiting reward first, and names that reward rather than the offer's", () => {
    expect(teaserText(offer, card({ stamps: 1, rewards: 1, reward: "Free cookie" }))).toEqual({
      title: "Your free cookie is ready!",
      line: "Claim my reward",
    })
    expect(teaserText(offer, card({ rewards: 1, reward: "10% off" })).title).toBe("Your reward is ready: 10% off")
    expect(teaserText(offer, card({ rewards: 2, reward: "Free cookie" })).title).toBe("Your 2 rewards are ready!")
  })
  it("never shows more than a full card", () => {
    expect(teaserText(offer, card({ stamps: 9 }))).toEqual({ title: "Your card is full", line: "8 of 8 stamps" })
  })
})

describe("greetingAt", () => {
  const at = (iso: string) => greetingAt(new Date(iso), "Asia/Karachi") // UTC+5
  it("follows the café's clock", () => {
    expect(at("2026-12-07T00:00:00Z")).toBe("Good morning")
    expect(at("2026-12-07T07:00:00Z")).toBe("Good afternoon")
    expect(at("2026-12-07T12:00:00Z")).toBe("Good evening")
    expect(at("2026-12-06T23:59:00Z")).toBe("Good evening")
  })
})

describe("formatDayShort", () => {
  it("drops :00 and keeps the rest", () => {
    expect(formatDayShort([["08:00", "23:30"]])).toBe("8 AM – 11:30 PM")
    expect(formatDayShort([])).toBe("Closed")
    expect(formatDayShort(undefined)).toBe("—")
  })
})

describe("mascot moods", () => {
  it("blends between two ratings and stays inside 1 to 5", () => {
    expect(blendMoods(4)).toEqual(MOODS[4])
    expect(blendMoods(4.5).open).toBe((MOODS[4].open + MOODS[5].open) / 2)
    expect(blendMoods(9)).toEqual(MOODS[5])
    expect(blendMoods(0)).toEqual(MOODS[1])
  })
  it("climbs with every stamp and celebrates a full card", () => {
    expect(stampMood(1, 8).peek).toBeGreaterThan(stampMood(6, 8).peek)
    expect(stampMood(8, 8)).toBe(MOODS[5])
    expect(stampMood(9, 8)).toBe(MOODS[5])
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
