/**
 * Letters for an avatar without a photo: the first letter of the first two words, the same rule on
 * every screen. "CAFE BAKLAVA" → "CB"; "Kolachi" → "K"; "Tea & Toast" → "TT". Without a name, the
 * part of the email before the @ is used ("zara.khan@…" → "ZK"); without either, "?".
 */
export function initials(name: string | null | undefined, email?: string | null) {
  const words = name?.trim() ? name.split(/\s+/) : (email?.split("@")[0] ?? "").split(/[._-]+/)
  return (
    words
      .filter((w) => /[\p{L}\p{N}]/u.test(w))
      .slice(0, 2)
      .map((w) => [...w][0]!.toUpperCase())
      .join("") || "?"
  )
}
