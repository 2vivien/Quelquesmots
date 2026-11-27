/**
 * Génère les icônes PWA à partir du vrai logo « Quelques mots » (wordmark Newsreader
 * + signature italique + plume). Le rendu se fait dans Chromium avec les polices du
 * projet, puis les PNG sont redimensionnés avec sharp.
 *
 *   node scripts/generate-pwa-icons.mjs
 *
 * Dépendances : playwright + sharp (déjà présentes dans le projet).
 */
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "icons");

async function dataUri(file, mime) {
  const buffer = await readFile(path.join(root, file));
  return `data:${mime};base64,${buffer.toString("base64")}`;
}

const fontNormal = await dataUri("app/fonts/newsreader-normal.woff2", "font/woff2");
const fontItalic = await dataUri("app/fonts/newsreader-italic.woff2", "font/woff2");
const feather = await dataUri("public/icons/feather-source.png", "image/png");

const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
@font-face { font-family: Newsreader; src: url("${fontNormal}") format("woff2"); font-weight: 400; }
@font-face { font-family: NewsreaderItalic; src: url("${fontItalic}") format("woff2"); font-weight: 400; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1024px; height: 1024px; background: #ffffff; }
#icon { position: relative; width: 1024px; height: 1024px; background: #ffffff; overflow: hidden; }
#content { position: absolute; inset: 0; display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 34px; }
#content.maskable { transform: scale(0.78); }
img { width: 156px; height: 191px; object-fit: contain; }
.wordmark { font-family: Newsreader, Georgia, serif; font-size: 126px; line-height: 1;
  letter-spacing: -4px; color: #282524; white-space: nowrap; }
.signature { font-family: NewsreaderItalic, Georgia, serif; font-size: 30px;
  font-style: italic; color: #6E6759; white-space: nowrap; }
#splash { position: relative; width: 1242px; height: 2436px; background: #ffffff; overflow: hidden; }
#splash-content { position: absolute; top: 46%; left: 0; right: 0; transform: translateY(-50%);
  display: flex; flex-direction: column; align-items: center; gap: 40px; }
#splash img { width: 250px; height: 306px; }
#splash .wordmark { font-size: 150px; letter-spacing: -5px; }
#splash .signature { font-size: 36px; }
</style></head><body>
<div id="icon"><div id="content">
  <img src="${feather}" alt="">
  <div class="wordmark">Quelques mots</div>
  <div class="signature">Un espace où les mots restent.</div>
</div></div>
<div id="splash"><div id="splash-content">
  <img src="${feather}" alt="">
  <div class="wordmark">Quelques mots</div>
  <div class="signature">Un espace où les mots restent.</div>
</div></div>
</body></html>`;

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);

  const shots = {
    "icon-full": await page.locator("#icon").screenshot(),
    "icon-maskable": await (async () => {
      await page.evaluate(() => document.querySelector("#content")?.classList.add("maskable"));
      const buffer = await page.locator("#icon").screenshot();
      await page.evaluate(() => document.querySelector("#content")?.classList.remove("maskable"));
      return buffer;
    })(),
  };

  const sizes = [192, 256, 384, 512];
  for (const size of sizes) {
    await sharp(shots["icon-full"]).resize(size, size).png().toFile(path.join(outDir, `icon-${size}.png`));
  }
  for (const size of [192, 512]) {
    await sharp(shots["icon-maskable"]).resize(size, size).png().toFile(path.join(outDir, `maskable-${size}.png`));
  }
  await sharp(shots["icon-full"]).resize(180, 180).png().toFile(path.join(outDir, "apple-touch-icon.png"));
  // Favicon : plume seule sur fond blanc (le wordmark serait illisible à 32 px).
  const featherPng = await readFile(path.join(root, "public", "icons", "feather-source.png"));
  const featherOnWhite = await sharp({ create: { width: 512, height: 512, channels: 4, background: "#ffffff" } })
    .composite([{ input: featherPng, fit: "contain" }]).png().toBuffer();
  await sharp(featherOnWhite).resize(64, 64).png().toFile(path.join(root, "app", "icon.png"));

  const splashPage = await browser.newPage({ viewport: { width: 1242, height: 2436 }, deviceScaleFactor: 1 });
  await splashPage.setContent(html, { waitUntil: "load" });
  await splashPage.evaluate(() => document.fonts.ready);
  const splash = await splashPage.locator("#splash").screenshot();
  await sharp(splash).png().toFile(path.join(outDir, "splash-1242x2436.png"));

  // Favicon léger pour les onglets (plume seule, fond blanc).
  await sharp(featherOnWhite).resize(32, 32).png().toFile(path.join(outDir, "favicon-32.png"));

  // Badge monochrome pour la barre d'état Android (plume blanche sur fond transparent).
  await sharp(featherPng).resize(72, 72, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .tint("#ffffff").png().toFile(path.join(outDir, "badge-72.png"));

  await writeFile(path.join(outDir, "README.txt"),
    "Icônes générées par scripts/generate-pwa-icons.mjs à partir du logo officiel (Newsreader + plume).\n");
  console.log("Icônes PWA générées dans public/icons/ et app/icon.png");
} finally {
  await browser.close();
}
