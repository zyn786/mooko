import "server-only"
import { isV2Enabled } from "@/config/flags"
import { optionalServerEnv } from "@/config/server-env"

/** "Help me choose" takes the guest's own words only with the flag on and a key set. */
export function isAiPicksEnabled(): boolean {
  return isV2Enabled("AI_PICKS") && optionalServerEnv("DEEPSEEK_API_KEY") !== null
}
