/**
 * Génère les icônes PWA à partir du vrai pictogramme « Quelques mots » (la plume).
 * Fond blanc, bords arrondis, aucun texte dans l'icône.
 *
 *   node scripts/generate-pwa-icons.mjs
 */
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "icons");
const featherBuffer = await readFile(path.join(root, "public", "images", "editorial", "plume.png"));
const feather = `data:image/png;base64,${featherBuffer.toString("base64")}`;

const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1024px; height: 1024px; background: transparent; }
#icon { position: relative; width: 1024px; height: 1024px; }
.card { position: absolute; inset: 0; background: #ffffff; border-radius: 220px;
  display: flex; align-items: center; justify-content: center; overflow: hidden; }
.card img { height: 800px; width: auto; max-width: 820px; object-fit: contain; }
#maskable { position: relative; width: 1024px; height: 1024px; background: #ffffff;
  display: flex; align-items: center; justify-content: center; }
#maskable img { height: 610px; width: auto; max-width: 620px; object-fit: contain; }
#splash { position: relative; width: 1242px; height: 2436px; background: #ffffff; overflow: hidden; }
#splash .card { position: absolute; top: 760px; left: 121px; width: 1000px; height: 1000px; }
#splash .card img { height: 790px; }
</style></head><body>
<div id="icon"><div class="card"><img src="${feather}" alt=""></div></div>
<div id="maskable"><img src="${feather}" alt=""></div>
<div id="splash"><div class="card"><img src="${feather}" alt=""></div></div>
</body></html>`;

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: "load" });
  const icon = await page.locator("#icon").screenshot({ omitBackground: true });
  const maskable = await page.locator("#maskable").screenshot();

  for (const size of [192, 256, 384, 512]) {
    await sharp(icon).resize(size, size).png().toFile(path.join(outDir, `icon-${size}.png`));
  }
  for (const size of [192, 512]) {
    await sharp(maskable).resize(size, size).png().toFile(path.join(outDir, `maskable-${size}.png`));
  }
  await sharp(icon).resize(180, 180).png().toFile(path.join(outDir, "apple-touch-icon.png"));
  await sharp(icon).resize(64, 64).png().toFile(path.join(root, "app", "icon.png"));
  await sharp(icon).resize(32, 32).png().toFile(path.join(outDir, "favicon-32.png"));

  // Badge Android : plume blanche sur fond transparent (pas de carré).
  await sharp(featherBuffer).resize(72, 72, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .tint("#ffffff").png().toFile(path.join(outDir, "badge-72.png"));

  const splashPage = await browser.newPage({ viewport: { width: 1242, height: 2436 }, deviceScaleFactor: 1 });
  await splashPage.setContent(html, { waitUntil: "load" });
  await splashPage.locator("#splash").screenshot().then((buffer) =>
    sharp(buffer).png().toFile(path.join(outDir, "splash-1242x2436.png")));

  await writeFile(path.join(outDir, "README.txt"),
    "Icônes générées par scripts/generate-pwa-icons.mjs : plume officielle sur fond blanc à bords arrondis, sans texte.\n");
  console.log("Icônes PWA générées (plume seule, fond blanc, bords arrondis).");
} finally {
  await browser.close();
}
