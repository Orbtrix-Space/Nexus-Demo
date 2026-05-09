// Boots a headless chromium, uploads the sample target deck, runs the
// optimizer, then screenshots each page so I can audit alignment.
//
// Run: cd frontend && node verify-pages.mjs
// Output: ./screenshots/<page>.png

import { chromium } from "playwright";
import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SAMPLE = path.join(ROOT, "samples", "target_deck_sample.xlsx");
const OUT_DIR = path.join(__dirname, "screenshots");

const PAGES = ["Dashboard", "Orbit Definition", "Target Deck", "Scheduling", "Analytics", "System Status"];

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();

  // Surface page console errors so I can see runtime issues.
  page.on("console", (msg) => {
    if (msg.type() === "error") console.log("[browser console error]", msg.text());
  });
  page.on("pageerror", (err) => console.log("[browser pageerror]", err.message));

  console.log("→ http://localhost:5173");
  await page.goto("http://localhost:5173", { waitUntil: "networkidle", timeout: 30000 });

  // Capture the login screen before signing in
  await page.waitForSelector("button", { timeout: 5000 }).catch(() => null);
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT_DIR, "login.png"), fullPage: false });
  console.log("  saved login.png");

  // Sign in with default demo credentials
  await page.fill('input[autocomplete="username"]', "admin");
  await page.fill('input[autocomplete="current-password"]', "demo123");
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForTimeout(800);

  // Upload sample target deck via hidden <input type="file">
  console.log("→ uploading sample deck");
  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles(SAMPLE);

  // Wait for the dropzone to show ingested target count (e.g. "30 targets")
  await page.waitForSelector("text=/\\d+ targets/", { timeout: 15000 });

  // Click RUN OPTIMIZATION
  console.log("→ running optimization");
  await page.getByRole("button", { name: /run optimization/i }).click();

  // Wait for the bottom status bar to confirm "Scheduled X of Y targets"
  await page.waitForSelector("text=/Scheduled \\d+ of \\d+ targets/", { timeout: 30000 });
  await page.waitForTimeout(800); // let charts settle

  // Visit + screenshot each page
  for (const label of PAGES) {
    console.log(`→ ${label}`);
    await page.getByRole("button", { name: new RegExp(`^${label}$`, "i") }).first().click();

    // Scheduling has a vis-timeline that needs a few extra frames to settle
    // (init effect, ResizeObserver redraw, then setWindow on item replace).
    if (label === "Scheduling") {
      await page.waitForSelector(".vis-item", { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(2500);
    } else {
      await page.waitForTimeout(1000);
    }

    const file = path.join(OUT_DIR, `${label.toLowerCase().replace(/\s+/g, "-")}.png`);
    await page.screenshot({ path: file, fullPage: false });
    console.log(`  saved ${file}`);
  }

  await browser.close();
  console.log("done");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
