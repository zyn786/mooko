/**
 * Renders every static Open Graph image to public/og/*.png (1200x630).
 *
 *   pnpm og:build            # all pages
 *   pnpm og:build register   # one page
 *
 * Needs (dev): satori, @resvg/resvg-js, sharp, tsx
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";
import { FONT_FAMILY, FONT_WEIGHTS, OG_SIZE } from "../../src/lib/og/tokens";
import { OG_RENDERERS } from "../../src/lib/og/pages";
import { OG_IMAGES, type OgKey } from "../../src/lib/og/registry";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT_DIR = path.join(ROOT, "public/og");
const MAX_BYTES = 300 * 1024; // WhatsApp drops link-preview images that are much larger than this

async function loadFonts() {
  return Promise.all(
    FONT_WEIGHTS.map(async (weight) => ({
      name: FONT_FAMILY,
      weight,
      style: "normal" as const,
      data: await readFile(path.join(ROOT, `src/lib/og/fonts/PlusJakartaSans-${weight}.woff`)),
    })),
  );
}

async function renderPng(element: Parameters<typeof satori>[0]) {
  const svg = await satori(element, { ...OG_SIZE, fonts: await loadFonts() });
  const raw = new Resvg(svg, { fitTo: { mode: "width", value: OG_SIZE.width } }).render().asPng();
  // Full-colour PNG keeps the lime glow smooth (no banding); sizes stay well under WhatsApp's ~300 KB comfort zone.
  return sharp(raw).png({ compressionLevel: 9, adaptiveFiltering: true, effort: 10 }).toBuffer();
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const only = process.argv[2] as OgKey | undefined;
  const keys = (Object.keys(OG_IMAGES) as OgKey[]).filter((k) => !only || k === only);

  for (const key of keys) {
    const page = OG_IMAGES[key];
    const png = await renderPng(OG_RENDERERS[key]());
    const meta = await sharp(png).metadata();
    if (meta.width !== OG_SIZE.width || meta.height !== OG_SIZE.height) {
      throw new Error(`${page.file}: expected ${OG_SIZE.width}x${OG_SIZE.height}, got ${meta.width}x${meta.height}`);
    }
    if (png.length > MAX_BYTES) throw new Error(`${page.file}: ${png.length} bytes exceeds ${MAX_BYTES}`);
    await writeFile(path.join(OUT_DIR, page.file), png);
    console.log(`${page.file}  ${meta.width}x${meta.height}  ${(png.length / 1024).toFixed(0)} KB`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
