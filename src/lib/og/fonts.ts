import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { FONT_FAMILY } from "./tokens";

/**
 * Font loader for Next.js image routes (opengraph-image.tsx), Node.js runtime.
 * Literal paths from process.cwd() are what Next/Vercel file tracing needs to ship the fonts.
 */
export async function loadOgFonts() {
  const files = await Promise.all([
    readFile(join(process.cwd(), "src/lib/og/fonts/PlusJakartaSans-500.woff")),
    readFile(join(process.cwd(), "src/lib/og/fonts/PlusJakartaSans-600.woff")),
    readFile(join(process.cwd(), "src/lib/og/fonts/PlusJakartaSans-700.woff")),
    readFile(join(process.cwd(), "src/lib/og/fonts/PlusJakartaSans-800.woff")),
  ]);
  return ([500, 600, 700, 800] as const).map((weight, i) => ({
    name: FONT_FAMILY,
    weight,
    style: "normal" as const,
    data: files[i],
  }));
}
