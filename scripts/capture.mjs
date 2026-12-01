// Renders review screenshots from the built site, so a theme or block change
// is judged against real pages instead of descriptions. Output lands in
// capture/ which is gitignored.
//
//   node scripts/capture.mjs themes <id...>
//     the components demo page under each theme, light and dark, desktop
//   node scripts/capture.mjs blocks <slug...>
//     each block page under the four extreme themes, both modes, 1280 and 375
//   node scripts/capture.mjs page <route...>
//     each site route as a visitor first sees it (the default theme), both
//     modes, 1280 and 375, e.g. page /themes /
//   node scripts/capture.mjs nesting <id...>
//     no images: sets the /themes page to each given theme in turn and checks
//     every nested preview against the same theme set as the page theme, so
//     a page theme leaking into a preview fails, e.g. nesting aqua module system
//
// Exits nonzero when any captured page horizontally overflows its viewport,
// or when any nested preview differs from its theme on its own, so a gate step
// can assert on it.
//
// A full page shot paints a background-attachment: fixed wallpaper (aqua, aero,
// liquid) only in the first viewport, so below the fold those grounds look
// plain gray in the image. They render fine in a real viewport; judge them from
// the top of the page or a viewport shot.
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
if (!["themes", "blocks", "page", "nesting"].includes(command) || items.length === 0) {
  console.error("usage: node scripts/capture.mjs themes <id...> | blocks <slug...> | page <route...> | nesting <id...>");
  process.exit(1);
}

// What a preview shows of its theme: the ground, the card, the title and the
// buttons, read as computed style.
const PARTS = {
  ground: ".wallpaper",
  card: ".panel",
  title: '[data-slot="card-title"]',
  primary: '.mi-button[data-variant="primary"]',
  secondary: '.mi-button[data-variant="secondary"]',
};
const PROPS = [
  "color", "backgroundColor", "backgroundImage",
  ...["Top", "Right", "Bottom", "Left"].flatMap((s) => [`border${s}Color`, `border${s}Width`, `border${s}Style`]),
  "borderTopLeftRadius", "borderTopRightRadius", "borderBottomRightRadius", "borderBottomLeftRadius",
  "boxShadow", "textShadow", "fontFamily", "fontSize", "fontWeight", "fontStyle", "letterSpacing", "textTransform",
];

// Reads every preview on /themes with the page set to each theme in `roots`.
// The reference for a preview is the same preview with the page set to its
// own theme, where nothing else is in the way.
async function checkNesting(browser, base, roots) {
  const failures = [];
  for (const mode of MODES) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, colorScheme: mode });
    const res = await page.goto(base + "/themes/", { waitUntil: "networkidle" });
    if (!res?.ok()) throw new Error(`/themes/ answered ${res?.status()}. Is site/dist fresh?`);
    // A theme switch would otherwise be read mid transition.
    await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
    const result = await page.evaluate(([roots, mode, PARTS, PROPS]) => {
      const html = document.documentElement;
      html.dataset.mode = mode;
      const previews = [...document.querySelectorAll(".era-card, .folk-deck > li, .style-card")];
      const read = (el) => {
        const out = {};
        for (const [part, sel] of Object.entries(PARTS)) {
          const node = el.matches(sel) ? el : el.querySelector(sel);
          if (!node) continue;
          const cs = getComputedStyle(node);
          out[part] = Object.fromEntries(PROPS.map((p) => [p, cs[p]]));
        }
        return out;
      };
      const want = {};
      for (const el of previews) {
        html.dataset.theme = el.dataset.theme;
        want[el.dataset.theme] = read(el);
      }
      const diffs = [];
      for (const root of roots) {
        html.dataset.theme = root;
        for (const el of previews) {
          const id = el.dataset.theme;
          const got = read(el);
          for (const [part, props] of Object.entries(want[id])) {
            for (const [prop, value] of Object.entries(props)) {
              if (got[part]?.[prop] !== value) diffs.push({ root, id, part, prop, got: got[part]?.[prop], want: value });
            }
          }
        }
      }
      return { count: previews.length, diffs };
    }, [roots, mode, PARTS, PROPS]);
    await page.close();
    for (const root of roots) {
      const mine = result.diffs.filter((d) => d.root === root);
      const ids = [...new Set(mine.map((d) => d.id))];
      console.log(`${root} ${mode}: ${result.count - 1} nested previews, ${ids.length} differ from their own theme${ids.length ? `: ${ids.join(", ")}` : ""}`);
      for (const d of mine.slice(0, 12)) console.log(`  ${d.id} ${d.part} ${d.prop}: ${d.got}  (alone: ${d.want})`);
      if (mine.length > 12) console.log(`  and ${mine.length - 12} more`);
    }
    failures.push(...result.diffs);
  }
  return failures;
}

if (command === "nesting") {
  const { base, close } = await serveDist(join(root, "site/dist"));
  const browser = await chromium.launch({ executablePath: findChromium() });
  let failures;
  try {
    failures = await checkNesting(browser, base, items);
  } finally {
    await browser.close();
    close();
  }
  if (failures.length > 0) {
    console.error(`\n${failures.length} computed value(s) differ between a nested preview and its theme alone`);
    process.exit(1);
  }
  console.log("\nEvery nested preview matches its theme alone");
  process.exit(0);
}

// A route like "/docs/components" is served from "/docs/components/" (site/dist
// holds a directory per page) and named "docs-components"; "/" is "home".
const partsOf = (route) => route.split("/").filter(Boolean);
const urlOf = (route) => (partsOf(route).length ? `/${partsOf(route).join("/")}/` : "/");
const slugOf = (route) => partsOf(route).join("-") || "home";

const shots = [];
for (const item of items) {
  if (command === "themes") {
    for (const mode of MODES) {
      shots.push({ url: "/docs/components/", theme: item, mode, width: 1280, file: `${item}-${mode}.png` });
    }
  } else if (command === "page") {
    // No theme: the page keeps the one it ships with, so this is what a
    // first visit looks like.
    for (const mode of MODES) {
      for (const width of WIDTHS) {
        shots.push({ url: urlOf(item), mode, width, file: `page-${slugOf(item)}-${mode}-${width}.png` });
      }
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
// GPU compositing caps a capture at 16384 device pixels tall and quietly drops
// tiles past it, which a long page at 2x crosses. Software rendering has no cap.
const browser = await chromium.launch({ executablePath: findChromium(), args: ["--disable-gpu"] });
const overflowing = [];
try {
  for (const shot of shots) {
    const page = await browser.newPage({
      viewport: { width: shot.width, height: shot.width === 375 ? 812 : 800 },
      deviceScaleFactor: 2,
      // A dark mode visitor usually has a dark device too, and a nested
      // preview without its own data-mode follows the device, not the page.
      colorScheme: shot.mode,
    });
    const res = await page.goto(base + shot.url, { waitUntil: "networkidle" });
    if (!res?.ok()) throw new Error(`${shot.url} answered ${res?.status()}. Is the name right, and is site/dist fresh?`);
    await page.evaluate(([theme, mode]) => {
      if (theme) document.documentElement.dataset.theme = theme;
      document.documentElement.dataset.mode = mode;
    }, [shot.theme, shot.mode]);
    // client:visible islands hydrate only once seen, so walk the page before
    // measuring or shooting it, then settle back at the top. The site sets
    // scroll-behavior: smooth, so each jump says instant, or the walk lags
    // behind itself and the shot lands mid scroll.
    await page.evaluate(async () => {
      for (let y = 0; y <= document.body.scrollHeight; y += window.innerHeight) {
        window.scrollTo({ top: y, behavior: "instant" });
        await new Promise((r) => setTimeout(r, 50));
      }
      window.scrollTo({ top: 0, behavior: "instant" });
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
    console.log(`${shot.file}  ${shot.width}w ${shot.theme ?? "default"} ${shot.mode}${overflow ? "  OVERFLOWS" : ""}`);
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
