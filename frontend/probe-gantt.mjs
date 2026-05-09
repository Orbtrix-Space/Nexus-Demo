import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SAMPLE = path.resolve(__dirname, "..", "samples", "target_deck_sample.xlsx");

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });

const consoleMessages = [];
page.on("console", (m) => consoleMessages.push(`[${m.type()}] ${m.text()}`));
page.on("pageerror", (e) => consoleMessages.push(`[pageerror] ${e.message}`));

await page.goto("http://localhost:5173", { waitUntil: "networkidle" });
await page.locator('input[type="file"]').setInputFiles(SAMPLE);
await page.waitForSelector("text=/\\d+ targets/");
await page.getByRole("button", { name: /run optimization/i }).click();
await page.waitForSelector("text=/Scheduled \\d+ of \\d+ targets/");
await page.waitForTimeout(800);

await page.getByRole("button", { name: /^scheduling$/i }).first().click();
await page.waitForTimeout(1500);

const probe = await page.evaluate(async () => {
  const tl = document.querySelector(".vis-timeline");
  const center = document.querySelector(".vis-panel.vis-center");
  const labelset = document.querySelector(".vis-labelset");
  const tlRect = tl?.getBoundingClientRect();
  const centerRect = center?.getBoundingClientRect();
  const labelRect = labelset?.getBoundingClientRect();
  const items = document.querySelectorAll(".vis-item.task-imaging");
  const itemRects = Array.from(items).slice(0, 3).map((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height, cls: el.className, opacity: getComputedStyle(el).opacity, vis: getComputedStyle(el).visibility };
  });
  return { tlRect, centerRect, labelRect, itemRects, itemCount: items.length };
});

console.log("== probe ==");
console.log(JSON.stringify(probe, null, 2));
console.log("\n== console ==");
console.log(consoleMessages.join("\n"));

await browser.close();
