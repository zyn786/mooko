import "server-only"
import { createHash } from "node:crypto"
import { optionalServerEnv } from "@/config/server-env"

export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024
export const UPLOAD_FORMATS = "jpg,jpeg,png,webp"

export type ImageKind = "logo" | "cover" | "menu"

function config() {
  const cloudName = optionalServerEnv("CLOUDINARY_CLOUD_NAME")
  const apiKey = optionalServerEnv("CLOUDINARY_API_KEY")
  const apiSecret = optionalServerEnv("CLOUDINARY_API_SECRET")
  if (!cloudName || !apiKey || !apiSecret) return null
  return { cloudName, apiKey, apiSecret }
}

export function isCloudinaryConfigured() {
  return config() !== null
}

export function restaurantFolder(restaurantId: string, kind: ImageKind) {
  return `mooko/restaurants/${restaurantId}/${kind}`
}

/** Cloudinary signature: SHA-1 of alphabetically sorted params + API secret. */
export function signParams(params: Record<string, string | number>, apiSecret: string) {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&")
  return createHash("sha1").update(`${toSign}${apiSecret}`).digest("hex")
}

/**
 * Signed parameters for one direct browser→Cloudinary upload. The folder, formats and
 * incoming size limit are part of the signature, so the client cannot change them.
 */
export function createUploadSignature(restaurantId: string, kind: ImageKind) {
  const cfg = config()
  if (!cfg) return null
  const params = {
    folder: restaurantFolder(restaurantId, kind),
    timestamp: Math.floor(Date.now() / 1000),
    allowed_formats: UPLOAD_FORMATS,
    // Downscale huge originals on ingest.
    transformation: kind === "cover" ? "c_limit,w_2400,h_2400" : "c_limit,w_1200,h_1200",
  }
  return {
    cloudName: cfg.cloudName,
    apiKey: cfg.apiKey,
    signature: signParams(params, cfg.apiSecret),
    ...params,
  }
}

/** Mooko's own images (the /b/mooko founder photo). Signed only for Super Admins. */
export const BRAND_FOLDER = "mooko/brand"

export function createBrandUploadSignature() {
  const cfg = config()
  if (!cfg) return null
  const params = {
    folder: BRAND_FOLDER,
    timestamp: Math.floor(Date.now() / 1000),
    allowed_formats: UPLOAD_FORMATS,
    transformation: "c_limit,w_1200,h_1200",
  }
  return { cloudName: cfg.cloudName, apiKey: cfg.apiKey, signature: signParams(params, cfg.apiSecret), ...params }
}

/** True only for HTTPS delivery URLs of this account inside the brand folder. */
export function isBrandImageUrl(url: string): boolean {
  const cfg = config()
  if (!cfg) return false
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com") return false
    if (!parsed.pathname.startsWith(`/${cfg.cloudName}/image/upload/`)) return false
    return parsed.pathname.includes(`/${BRAND_FOLDER}/`)
  } catch {
    return false
  }
}

/** True only for HTTPS delivery URLs of this account inside the restaurant's folder. */
export function isRestaurantImageUrl(url: string, restaurantId: string): boolean {
  const cfg = config()
  if (!cfg) return false
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com") return false
    if (!parsed.pathname.startsWith(`/${cfg.cloudName}/image/upload/`)) return false
    return parsed.pathname.includes(`/mooko/restaurants/${restaurantId}/`)
  } catch {
    return false
  }
}
