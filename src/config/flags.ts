import "server-only"

/**
 * V2 feature flags. Each V2 engine ships behind `V2_<ENGINE>`, default off. With every flag
 * off, V1 behaves exactly as before: no V2 UI is rendered and no V2 route is served.
 * A flag is on only when its value is exactly "on" (see .env.example and `pnpm check:env`).
 * The rules live in `flag-rules.ts` so next.config.ts and the proxy share them.
 */
export { V2_FLAGS, isV2Enabled, type V2Flag } from "./flag-rules"
