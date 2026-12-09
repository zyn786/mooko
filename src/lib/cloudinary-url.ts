/**
 * Inserts Cloudinary delivery transformations into an upload URL:
 *   https://res.cloudinary.com/demo/image/upload/v1/x.jpg
 *   → https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_fill,w_800,h_450/v1/x.jpg
 * Non-Cloudinary URLs are returned unchanged.
 */
export function cldUrl(url: string, opts: { width: number; height?: number; crop?: "fill" | "limit" | "thumb" }): string {
  const marker = "/image/upload/"
  const index = url.indexOf(marker)
  if (!url.startsWith("https://res.cloudinary.com/") || index === -1) return url
  const parts = ["f_auto", "q_auto", `c_${opts.crop ?? "fill"}`, `w_${opts.width}`]
  if (opts.height) parts.push(`h_${opts.height}`)
  if (opts.crop !== "limit") parts.push("g_auto")
  const head = url.slice(0, index + marker.length)
  return `${head}${parts.join(",")}/${url.slice(index + marker.length)}`
}

/**
 * Square thumbnail for dense lists (dashboard rows): f_auto,q_auto:eco,c_fill,g_auto,w_{w},h_{w}.
 * Eco quality is fine at 56–80px and roughly halves the bytes. Non-Cloudinary URLs pass through.
 */
export function thumb(url: string, w: number): string {
  const marker = "/image/upload/"
  const index = url.indexOf(marker)
  if (!url.startsWith("https://res.cloudinary.com/") || index === -1) return url
  const head = url.slice(0, index + marker.length)
  return `${head}f_auto,q_auto:eco,c_fill,g_auto,w_${w},h_${w}/${url.slice(index + marker.length)}`
}

/** srcset across widths, keeping the aspect ratio when a height ratio is given. */
export function cldSrcSet(url: string, widths: number[], ratio?: number): string {
  return widths.map((w) => `${cldUrl(url, { width: w, height: ratio ? Math.round(w * ratio) : undefined })} ${w}w`).join(", ")
}
