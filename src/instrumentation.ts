import type { Instrumentation } from "next"

/**
 * Error monitoring: every unhandled server error (pages, route handlers, server actions, proxy)
 * is written as ONE structured JSON line, which Vercel's log search and alerting can filter on
 * `"type":"server_error"`. No request bodies, cookies, query strings or user data are logged:
 * only the route pattern, method and error. The `digest` matches the code shown on the error
 * page, so a user's screenshot can be traced to the log line.
 *
 * To forward to an external service later (e.g. Sentry), call it here; nothing else changes.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const err = error as Error & { digest?: string }
  console.error(
    JSON.stringify({
      type: "server_error",
      // Epoch milliseconds from the timing API. This also runs while a page prerenders, where any
      // `new Date()` (even from a number) is refused as an "unstable value" and hides the real
      // error. Log lines carry their own timestamp too.
      timeMs: Math.round(performance.timeOrigin + performance.now()),
      digest: err.digest,
      name: err.name,
      message: (err.message ?? "").slice(0, 500),
      method: request.method,
      // Path without the query string (which can carry tokens or emails).
      path: request.path.split("?")[0],
      route: context.routePath,
      routeType: context.routeType,
      renderSource: "renderSource" in context ? context.renderSource : undefined,
      version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7),
    }),
  )
}
