import "server-only"
// web-push 4 is ESM with named exports only.
import { WebPushError, sendNotification } from "web-push"
import type { PushPayload } from "./core"

export type PushTarget = { endpoint: string; p256dh: string; auth: string }

export type PushResult =
  | { ok: true; status: number }
  /** `gone`: the browser dropped the subscription (404/410), so it is revoked. */
  | { ok: false; gone: boolean; status: number }

/** A web push provider. Swapping it never touches the engine. */
export type PushProvider = {
  send(target: PushTarget, payload: PushPayload, options: { topic: string; ttlSeconds: number }): Promise<PushResult>
}

/** Web Push with VAPID (RFC 8030/8291/8292) via the `web-push` package. */
export function createWebPushProvider(keys: { publicKey: string; privateKey: string; subject: string }): PushProvider {
  return {
    async send(target, payload, options) {
      try {
        const res = await sendNotification(
          { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
          JSON.stringify(payload),
          {
            TTL: options.ttlSeconds,
            // Same topic = the push service keeps one copy, so a retried send doesn't show twice.
            topic: options.topic,
            urgency: "normal",
            timeout: 10_000,
            vapidDetails: keys,
          },
        )
        return { ok: true, status: res.statusCode }
      } catch (error) {
        if (error instanceof WebPushError) {
          return { ok: false, gone: error.statusCode === 404 || error.statusCode === 410, status: error.statusCode }
        }
        return { ok: false, gone: false, status: 0 }
      }
    },
  }
}
