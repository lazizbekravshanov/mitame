import { describe, expect, it } from "vitest";
import { checkAll, checkTheme, contrast, expandSelector, mergeRules, parseRules } from "../scripts/contrast";
import type { TokenFile } from "../scripts/build-tokens";
import { THEMES } from "../scripts/build-tokens";

describe("contrast maths", () => {
  it("matches the WCAG reference ratios", () => {
    expect(contrast("#000000", "#FFFFFF")).toBe(21);
    expect(contrast("#FFFFFF", "#FFFFFF")).toBe(1);
    expect(contrast("#777777", "#FFFFFF")).toBeCloseTo(4.48, 1);
  });

  it("composites a translucent ink onto its surface first", () => {
    // 50% black over white is mid grey, not black.
    expect(contrast("#00000080", "#FFFFFF")).toBeLessThan(contrast("#000000", "#FFFFFF"));
    expect(contrast("#00000080", "#FFFFFF")).toBeCloseTo(contrast("#7F7F7F", "#FFFFFF"), 0);
  });
});

describe("CSS reading", () => {
  it("flattens at-rules and keeps the last value for a property", () => {
    const rules = parseRules(`@layer components { a { color: red; color: blue } @media (x) { b { color: green } } }`, "t.css");
    expect(rules.map((r) => r.selector)).toEqual(["a", "b"]);
    expect(rules[0]!.decls["color"]).toBe("blue");
  });

  it("splits a grouped selector into one rule per branch", () => {
    expect(expandSelector("a, b")).toEqual(["a", "b"]);
    expect(expandSelector(':is([data-slot="x"], [data-slot="y"]):focus')).toEqual([
      '[data-slot="x"]:focus',
      '[data-slot="y"]:focus',
    ]);
  });

  it("merges base and theme like the cascade does", () => {
    const merged = mergeRules([
      ...parseRules(`[data-slot="field-error"] { color: var(--mi-danger) }`, "base.css"),
      ...parseRules(`:where([data-theme="t"]) [data-slot="field-error"] { background: var(--mi-danger); color: #000 }`, "t.css"),
    ]);
    const entry = merged.get('[data-slot="field-error"]')!;
    expect(entry.color!.value).toBe("#000");
    expect(entry.background!.value).toBe("var(--mi-danger)");
  });
});

// Pinned per theme on purpose: a drop means the checker stopped seeing
// something it used to measure in that theme, and a rise is new coverage that
// deserves a deliberate pin. Regenerate a theme's number with
// `node scripts/contrast.ts --theme <id>` and read the "N/N pairs pass" line.
// Never change a pin to make a red run green.
const PINNED_PAIRS: Record<string, number> = {
  aqua: 133,
  liquid: 120,
  platinum: 95,
  brutalist: 69,
  urban: 73,
  paper: 84,
  terminal: 71,
  neon: 110,
  sumi: 92,
  bevel: 73,
  linen: 116,
  pixel: 64,
  clay: 76,
  blueprint: 82,
  notebook: 90,
  system: 28,
  aero: 154,
  module: 82,
  cube: 104,
  homepage: 85,
  gloss: 134,
  flatland: 98,
  glow: 79,
  cocoa: 84,
  floe: 92,
  moss: 88,
  briar: 80,
  fang: 80,
  rainfall: 86,
  groove: 80,
  riso: 121,
  broadsheet: 76,
  folio: 72,
  archive: 82,
  swiss: 72,
  mercury: 144,
  aurora: 88,
  vapor: 98,
  solar: 88,
  milk: 88,
  velvet: 88,
  abyss: 86,
  academia: 86,
  gothic: 84,
  candy: 92,
  dial: 116,
  transit: 80,
  eink: 75,
  steel: 80,
};

describe("every theme", () => {
  const checks = checkAll();

  it("passes WCAG AA on every pair we can resolve to a flat colour", () => {
    const failures = checks
      .filter((c) => !c.advisory && !c.passes)
      .map((c) => `${c.theme} ${c.mode}: ${c.pair} ${c.fg} on ${c.bg} = ${c.ratio} (needs ${c.min})\n    ${c.source}`);
    expect(failures).toEqual([]);
  });

  it("checks a pinned number of pairs per theme, so a parser regression cannot pass by finding nothing", () => {
    const enforced = checks.filter((c) => !c.advisory);
    const counts: Record<string, number> = {};
    for (const c of enforced) counts[c.theme] = (counts[c.theme] ?? 0) + 1;
    const unpinned = Object.keys(THEMES).filter((id) => !(id in PINNED_PAIRS));
    expect(unpinned, "every theme in THEMES needs a PINNED_PAIRS entry").toEqual([]);
    expect(counts).toEqual(PINNED_PAIRS);
  });

  it("measures the switch in every theme: track against its surface, thumb against the track", () => {
    // The switch has no ink, so before boundaries were measured it produced
    // zero pairs, and real 1.4.11 failures shipped unseen.
    const tracks = checks.filter((c) => !c.advisory && c.pair.startsWith("switch track"));
    const thumbs = checks.filter((c) => !c.advisory && c.pair.startsWith("switch thumb"));
    expect(new Set(tracks.map((c) => c.theme)).size).toBe(Object.keys(THEMES).length);
    expect(new Set(thumbs.map((c) => c.theme)).size).toBe(Object.keys(THEMES).length);
    for (const c of [...tracks, ...thumbs]) expect(c.min).toBe(3);
  });

  it("measures form control borders as non text boundaries", () => {
    const borders = checks.filter((c) => !c.advisory && / boundary on /.test(c.pair));
    for (const slot of ["field-input", "select-trigger", "checkbox-box"]) {
      expect(borders.some((c) => c.pair.startsWith(slot))).toBe(true);
    }
    for (const c of borders) expect(c.min).toBe(3);
  });
});

describe("custom properties are substituted where they are declared", () => {
  // A var() inside a custom property resolves against the element the property
  // is declared on. A gradient held on the theme that reaches for a --mi-tone
  // only a button sets is invalid, and the button paints nothing. The checker
  // used to substitute lazily and report that fill as fine, which is worse than
  // missing it: it passes a theme whose buttons are invisible.
  const tokens: TokenFile = {
    collection: "trap",
    modes: ["light", "dark"],
    tokens: [
      { name: "color/bg", type: "COLOR", values: { light: "#FFFFFF", dark: "#000000" } },
      { name: "color/fg", type: "COLOR", values: { light: "#111111", dark: "#EEEEEE" } },
      { name: "color/accent", type: "COLOR", values: { light: "#0A5", dark: "#0A5" } },
      { name: "color/accent-fg", type: "COLOR", values: { light: "#FFFFFF", dark: "#FFFFFF" } },
    ],
  };

  // The shape that bit a real theme: the fill is declared on the plain button
  // and the tone that fill reaches for is declared on the variant, together
  // with the label colour. The variant is the rule the checker measures.
  const check = (declaration: string) =>
    checkTheme(
      tokens,
      parseRules(
        `@layer components {
          :where([data-theme="trap"]) { ${declaration} }
          :where([data-theme="trap"]) .mi-button { background: var(--gel); }
          :where([data-theme="trap"]) .mi-button[data-variant="primary"] { --mi-tone: var(--mi-accent); color: var(--mi-accent-fg); }
        }`,
        "trap.css",
      ),
    );

  it("reports a theme level gradient that reaches for a rule level property as unresolved", () => {
    const pairs = check("--gel: linear-gradient(180deg, var(--mi-tone), var(--mi-tone));");
    // White on the accent would be a comfortable pass, which is exactly the
    // reassurance a browser would not give: the button paints nothing.
    const passedOnAccent = pairs.filter((c) => !c.advisory && c.fg === "#FFFFFF" && c.bg === "#00AA55");
    expect(passedOnAccent).toEqual([]);
    expect(pairs.some((c) => c.advisory)).toBe(true);
  });

  it("still resolves a gradient that only uses properties the theme itself declares", () => {
    const pairs = check("--gel: linear-gradient(180deg, var(--mi-accent), var(--mi-accent));");
    expect(pairs.filter((c) => !c.advisory && c.bg === "#00AA55").length).toBeGreaterThan(0);
  });
});
