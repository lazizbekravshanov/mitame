// Renders review screenshots from the built site, so a theme or block change
// is judged against real pages instead of descriptions. Output lands in
// capture/ which is gitignored.
//
//   node scripts/capture.mjs themes <id...>
//     the components demo page under each theme, light and dark, desktop
//   node scripts/capture.mjs blocks <slug...>
//     each block page under the four extreme themes, both modes, 1280 and 375
//
// Exits nonzero when any captured page horizontally overflows its viewport,
// so a gate step can assert on it.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { findChromium, serveDist } from "./lib/browser.mjs";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const out = join(root, "capture");

const MODES = ["light", "dark"];
const EXTREMES = ["system", "liquid", "brutalist", "eink"];
const WIDTHS = [1280, 375];

const [, , command, ...items] = process.argv;
if (!["themes", "blocks"].includes(command) || items.length === 0) {
  console.error("usage: node scripts/capture.mjs themes <id...> | blocks <slug...>");
  process.exit(1);
}

const shots = [];
for (const item of items) {
  if (command === "themes") {
    for (const mode of MODES) {
      shots.push({ url: "/docs/components/", theme: item, mode, width: 1280, file: `${item}-${mode}.png` });
    }
  } else {
    for (const theme of EXTREMES) {
      for (const mode of MODES) {
        for (const width of WIDTHS) {
          shots.push({ url: `/blocks/${item}/`, theme, mode, width, file: `${item}-${theme}-${mode}-${width}.png` });
        }
      }
    }
  }
}

mkdirSync(out, { recursive: true });
const { base, close } = await serveDist(join(root, "site/dist"));
const browser = await chromium.launch({ executablePath: findChromium() });
const overflowing = [];
try {
  for (const shot of shots) {
    const page = await browser.newPage({
      viewport: { width: shot.width, height: shot.width === 375 ? 812 : 800 },
      deviceScaleFactor: 2,
    });
    const res = await page.goto(base + shot.url, { waitUntil: "networkidle" });
    if (!res?.ok()) throw new Error(`${shot.url} answered ${res?.status()}. Is the name right, and is site/dist fresh?`);
    await page.evaluate(([theme, mode]) => {
      document.documentElement.dataset.theme = theme;
      document.documentElement.dataset.mode = mode;
    }, [shot.theme, shot.mode]);
    // client:visible islands hydrate only once seen, so walk the page before
    // measuring or shooting it, then settle back at the top.
    await page.evaluate(async () => {
      for (let y = 0; y <= document.body.scrollHeight; y += window.innerHeight) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 50));
      }
      window.scrollTo(0, 0);
      await document.fonts.ready;
    });
    await page.waitForLoadState("networkidle");
    // A page that scrolls sideways fails the gate.
    const overflow = await page.evaluate(() => {
      const doc = document.documentElement;
      return doc.scrollWidth > doc.clientWidth;
    });
    await page.screenshot({ path: join(out, shot.file), fullPage: true });
    await page.close();
    if (overflow) overflowing.push(shot.file);
    console.log(`${shot.file}  ${shot.width}w ${shot.theme} ${shot.mode}${overflow ? "  OVERFLOWS" : ""}`);
  }
} finally {
  await browser.close();
  close();
}
if (overflowing.length > 0) {
  console.error(`\n${overflowing.length} capture(s) overflow horizontally: ${overflowing.join(", ")}`);
  process.exit(1);
}
console.log(`\nWrote ${shots.length} images to capture/`);
