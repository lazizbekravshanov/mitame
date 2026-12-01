# 0.3.0 Design Program Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship 32 new themes and 20 page blocks (14 new, 6 rebuilt) as mitame 0.3.0, with the site regrouped for 49 themes and a 21-block gallery.

**Architecture:** Two repeating pipelines (a theme unit and a block unit) instantiated across 13 waves. Theme units touch only disjoint files and run in parallel worktrees; one integration task per wave edits the shared files and runs the generators. Block waves run sequentially inside the wave. Every wave merges to main only when its gate passes, because main is live for the shadcn CLI.

**Tech Stack:** TypeScript (NodeNext, strict), React 19, Astro site, vitest + jsdom, playwright-core (devDependency) for captures, the repo's own token/registry/contrast generators.

**Spec:** docs/specs/2026-11-30-design-program-design.md

## Global Constraints

- No new runtime dependencies; blocks compose `registry/ui`, `registry/icons` and semantic HTML only.
- Themes own material only: color, shadow, border, radius, type, token space and motion, glass. Never layout, sizing, structure. All theme rules inside `@layer components` via `:where([data-theme="<id>"])`.
- Vendor prefix order: `-webkit-` twin FIRST, standard property LAST (tests/build-parity.test.ts enforces).
- Every theme ships `light` AND `dark` modes; WCAG AA enforced by the contrast gate with per-theme pinned pair counts (exact equality).
- Folklore ids, tokens and marketing copy never use source-project names; every shipped hex differs visibly from the source's published values, re-derived in oklab; sources credited in CREDITS.md only.
- Blocks: no fetch, no timers, deterministic inline demo data; streaming and async states are static markup with `data-state` attributes and CSS-only indicators.
- `empty-states` block stays byte-identical; rebuilt blocks keep slug, target path and exported component name.
- A wave merges only complete, installable items. Never claim installed copies auto-upgrade.
- Commits: one reviewed commit per task, lowercase imperative subject, trailer `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`. Never push without the user's say; never touch PROMPT.md or .env.

## Review Focus

1. A theme id added without all six registration points (tokens, both-or-unified THEMES map, era css, theme.ts, site.css, SKILL.md): pinned by the llms-names-every-theme test added in Task 8 and the existing site/cli tests; Task 6 adds the build-parity-covers-every-theme-file assertion.
2. A theme passing light mode but failing dark (or the reverse): pinned by the per-theme contrast table of Task 3, which counts both modes and fails on any failing pair.
3. A block overflowing or losing focus visibility at 375px or under an extreme theme: pinned by the capture artifact of Task 4, mandatory in every block task's gate step.
4. A block that server-renders nondeterministically (random ids, dates, locale formatting): pinned by the double-SSR equality test added in Task 23 and applied to every block task.
5. A rebuilt block silently changing its exported name or target path, breaking re-adds: pinned by Task 23's export-and-target test over all 21 registry block items.

---

## Phase 0: program infrastructure (Tasks 1-4, land before any theme)

### Task 1: one THEMES source and the blurb field

**Files:**
- Create: `cli/themes.ts`
- Modify: `cli/registry.ts`, `scripts/build-tokens.ts`, `site/src/lib/theme.ts`, `tests/cli.test.ts`
- Test: `tests/cli.test.ts`

**Interfaces:**
- Produces: `cli/themes.ts` exporting `export const THEMES: Record<string, string>` (id to era directory, e.g. `aqua: "y2k"`) and `export const themePath = (id: string): string` returning `"<dir>/<id>"`. `scripts/build-tokens.ts` re-exports `THEMES` from it unchanged, so `scripts/contrast.ts`'s import keeps working. `site/src/lib/theme.ts` THEMES entries gain `blurb: string`.

- [ ] **Step 1: Write the failing test.** In tests/cli.test.ts replace the two-map parity assertion with: `THEMES` imported from `cli/themes.ts` is the single source (build-tokens re-export is reference-equal or deep-equal), and `themePath("aqua") === "y2k/aqua"`.
- [ ] **Step 2: Run `npx vitest run tests/cli.test.ts`.** Expected: FAIL (module does not exist).
- [ ] **Step 3: Create `cli/themes.ts`** with the 17 current entries copied from scripts/build-tokens.ts; rewrite cli/registry.ts to derive its paths via `themePath` (NodeNext import specifier `./themes.js`); make scripts/build-tokens.ts import and re-export from `../cli/themes.ts`. If the uncompiled-script import topology fights back (node type-stripping vs .js specifiers), FALLBACK per spec: keep both maps and the parity test, and every later task's "map entry" step edits both; note the fallback in the task result.
- [ ] **Step 4: Add `blurb: string` to the THEMES entries in site/src/lib/theme.ts** and backfill all 17 from the one-line descriptions already in site/src/pages/themes.astro (shorten to one sentence each).
- [ ] **Step 5: Run `npx vitest run && npx tsc --noEmit && npm run build && npm run site:build`.** Expected: all pass.
- [ ] **Step 6: Commit** `refactor: single THEMES source and a committed blurb per theme`.

### Task 2: token provenance from $source

**Files:**
- Modify: `scripts/build-tokens.ts`, `AGENTS.md`, `site/src/pages/themes.astro`
- Regenerate: `registry/themes/**/*.tokens.css`

**Interfaces:**
- Produces: generated tokens.css headers read `from tokens/<id>.json (<first line of $source>). Do not edit by hand.` New token files may declare `$source: "authored in repo, 0.3.0 design program"`.

- [ ] **Step 1: Modify the header writer in scripts/build-tokens.ts** to interpolate the token file's `$source` (truncated to 80 chars) instead of the hardcoded `(Figma)`; update the script's own top comment.
- [ ] **Step 2: Reword AGENTS.md's generated-files table row** (tokens "designed in Figma" becomes "designed in Figma or authored in repo; `$source` says which") and the themes.astro lede sentence the same way.
- [ ] **Step 3: Run `npm run tokens` and `npx vitest run`.** Expected: 17 regenerated files whose only diff is the header; tests pass (the counts-in-prose test tolerates the AGENTS wording; adjust phrasing if it greps literally).
- [ ] **Step 4: Commit** `chore: token provenance comes from $source`.

### Task 3: per-theme contrast pins

**Files:**
- Modify: `tests/contrast.test.ts`
- Test: itself

**Interfaces:**
- Produces: `const PINNED_PAIRS: Record<string, number>` in tests/contrast.test.ts, one entry per THEMES id. The test fails when (a) any theme lacks a pin, (b) any theme's enforced pair count differs from its pin in either direction, or (c) any pair fails AA. Each later theme task adds its own pin entry.

- [ ] **Step 1: Read how tests/contrast.test.ts currently obtains `enforced`** and whether the checker reports pairs tagged by theme; if not, extend the checker's exported report with a per-theme count (the per-theme CLI invocation `node scripts/contrast.ts <theme>` already exists, so the data does).
- [ ] **Step 2: Replace `expect(enforced.length).toBe(1530)` with PINNED_PAIRS**, initial values generated from the current report (sum must equal 1530), plus a comment naming the regeneration command.
- [ ] **Step 3: Run `npx vitest run tests/contrast.test.ts`.** Expected: PASS at 17 themes. Temporarily delete one pin and rerun to see the missing-pin failure fire, then restore.
- [ ] **Step 4: Commit** `test: contrast pins are per theme`.

### Task 4: the capture script

**Files:**
- Create: `scripts/capture.mjs`
- Test: manual invocation (it is a review artifact generator, not a vitest suite)

**Interfaces:**
- Produces: `node scripts/capture.mjs themes <id...>` renders the built site's components demo page under each given theme, light and dark, desktop, into `capture/<id>-<mode>.png`. `node scripts/capture.mjs blocks <slug...>` renders each block preview at 1280 and 375 wide under the four extreme themes (system, liquid, brutalist, eink), both modes, into `capture/<slug>-<theme>-<mode>-<width>.png`. Output dir `capture/` is gitignored. Exit nonzero when a page horizontally overflows its viewport (scrollWidth check), so the gate step can assert.

- [ ] **Step 1: Write scripts/capture.mjs** following the launch pattern of scripts/build-social.mjs (playwright-core + the resolver it already uses, serving site/dist statically). Keep it under ~150 lines; flags as above.
- [ ] **Step 2: Add `capture/` to .gitignore.** Run `npm run site:build && node scripts/capture.mjs themes aqua` and `node scripts/capture.mjs blocks sign-in`. Expected: PNGs appear, exit 0.
- [ ] **Step 3: Commit** `chore: capture script for theme and block review`.

---

## The theme unit template (referenced by Tasks 5, 7, 9, 11, 13, 15)

Each theme unit is one parallel task in a worktree (`isolation: worktree`). It delivers exactly three things and NEVER edits shared files; the wave's integration task does that.

**Files per unit:** Create `tokens/<id>.json`, `registry/themes/<dir>/<id>.css`. The design note travels in the task result, not the repo.

**Unit steps:**
- [ ] **U1: Write the design note** (10-20 lines): palette intent; motif inventory; what the theme does to button primary, card, switch, dialog, focus ring; light and dark stories; named nearest neighbors with the distinguishing line (the spec's catalogue line is the floor). Folklore notes additionally list kept relationships (hue families, temperature, contrast strategy) and state that hexes are oklab-rederived, with the source's values named for the reviewer to diff against.
- [ ] **U2: Author `tokens/<id>.json`**: shape `{"$source": "authored in repo, 0.3.0 design program", "collection": "<id>", "modes": ["light","dark"], "tokens": [...]}` with the same 37 token names as tokens/sumi.json (color/*, glass/*, radius/*, space/*, text/*, font/*, motion/*), values per the design note.
- [ ] **U3: Generate and write the CSS.** Add a TEMPORARY local entry to the THEMES map in the worktree, run `node scripts/build-tokens.ts <id>` (mkdir the era dir first if new), then hand-write `registry/themes/<dir>/<id>.css` with the head-comment convention, prefix order rule, no structural properties. Revert the temporary map edit before finishing; the integration task owns the real entry. Commit the two files: `feat: <id> theme tokens and material`.
- [ ] **U4: Self-check** with `node scripts/contrast.ts <id>` after a local tokens regen: zero failing pairs both modes. Record the per-theme enforced pair count in the task result for the integration task's pin entry.

## The wave integration template (referenced by Tasks 6, 8, 10, 12, 14, 16)

One task per theme wave, after its units merge. Edits every shared file once.

- [ ] **I1: Map and shelf entries for every theme in the wave:** `cli/themes.ts` (or both maps under the Task 1 fallback), `site/src/lib/theme.ts` (group, era, year, ready, blurb), `site/src/pages/themes.astro` (eras array with year, or the styles/folklore list), `site/src/styles/site.css` (@import + `[data-theme="<id>"] .wallpaper` rule each), `skills/mitame/SKILL.md` (ids + counts), README.md and AGENTS.md counts.
- [ ] **I2: Run the generators:** `npm run tokens`, `npm run registry`, `npm run meta`. Add each theme's pin to PINNED_PAIRS from the unit-reported counts.
- [ ] **I3: Gate:** `npx tsc --noEmit && npx vitest run && npm run build && npm run site:build`, then `node scripts/capture.mjs themes <wave ids>` and attach the capture paths to the task result for the family review.
- [ ] **I4: Commit** `feat: the <wave name> shelf` and merge the wave branch to main only when the reviewer approves the family (distinctness against the design notes' named neighbors is the first check).

---

## Phase 1: theme waves

### Task 5: W1 era units (6 parallel units via the theme unit template)

module (vintage, 1977), cube (vintage, 1989), homepage (y2k, 1998), gloss (y2k, 2006), flatland (now, 2014), glow (now, 2021). Each unit's design note starts from its spec catalogue line (section 2 of the spec); homepage styles bare `a:link`/`a:visited` colors inside its `:where` scope; glow's note states the no-glow-on-content rule.

### Task 6: W1 integration

The integration template, plus one-off additions:
- [ ] Add to tests/build-parity.test.ts (or a new assertion beside it): the parity scan iterates every file under registry/themes/ derived from THEMES, so a new theme file cannot escape the prefix-order check.
- [ ] Era timeline entries in themes.astro for the six, with years; leave the full copy rework to Task 17.

### Task 7: W2 folklore units (7 parallel units)

cocoa, floe, moss, briar, fang, rainfall, groove, all dir `folklore`. Notes follow the folklore extras in U1.

### Task 8: W2 integration, plus folklore rendering

The integration template, with `registry/themes/folklore/` created, plus:
- [ ] **Add group "Folklore"** to theme.ts entries and extend `site/src/components/ThemeSwitcher.tsx` and `TimeMachine.tsx` to render a third group (follow how ERAS and STYLES are consumed; export `FOLKLORE` beside them).
- [ ] **Make `site/src/lib/docs-md.ts` group-generic:** derive theme sections from the distinct groups present in THEMES instead of the two hardcoded filters.
- [ ] **Write the failing test first** in tests/site.test.ts (or docs test file): generated llms.txt names every id in THEMES. Run before the docs-md fix to see it fail on a Folklore theme, then after to see it pass.
- [ ] **Plain folklore section** in themes.astro between Eras and Styles reusing the styles-grid markup.

### Task 9: W3 print units (5): riso, broadsheet, folio, archive, swiss
### Task 10: W3 integration
### Task 11: W4 material and light units (5): mercury, aurora, vapor, solar, milk
### Task 12: W4 integration
### Task 13: W5 dark and mood units (4): velvet, abyss, academia, gothic (gothic's `font/display` token declares the blackletter stack with serif fallback; its unit result names the OFL webfont the site wave will load for previews)
### Task 14: W5 integration
### Task 15: W6 playful and functional units (5): candy, dial, transit, eink, steel (eink's motion tokens are 0; dial's note lists the materials standing in for hardware, no structural knobs)
### Task 16: W6 integration

Tasks 9-16 instantiate the two templates exactly; only the item lists and the per-unit notes above vary.

---

## Phase 2: the site wave

### Task 17: themes page rework and description flow (W7)

**Files:**
- Modify: `site/src/pages/themes.astro`, `site/src/lib/theme.ts` (if the blurb needs reshaping), `scripts/build-meta.ts`, `site/src/lib/docs-md.ts`, `cli/mcp.ts` (list_items line), `site/src/styles/site.css` (gothic preview webfont @font-face if W5 named one)
- Test: `tests/site.test.ts`, `tests/docs.test.ts`, `tests/mcp.test.ts`

**Interfaces:**
- Consumes: `blurb` from Task 1, all 49 themes registered.
- Produces: meta.json theme entries carry `blurb`; MCP list_items prints `<id>: <blurb>`; llms.txt theme lines carry the blurb; themes.astro renders 13 eras on the retuned timeline, the Folklore shelf, and Styles in the four catalogue clusters (print and paper; material and light; dark and mood; playful and functional).

- [ ] **Step 1: Write failing tests:** meta.json entry for a sampled theme has a nonempty `blurb`; llms.txt theme line contains it; MCP list_items output contains it.
- [ ] **Step 2: Flow the blurb** through build-meta.ts, docs-md.ts and cli/mcp.ts. Run the tests to green.
- [ ] **Step 3: Rework themes.astro:** interleave the 6 new era entries by year; rewrite the system entry's title (no longer "The first one") and the page description's year range (1977 to 2026); retune `spacing()` for 13 stops (flatland splits the largest gap; the clamp motivation sentence is gone); render Folklore as its own designed shelf; render the 29 styles under the four cluster headings. Keep the page static; previews stay `client:visible`.
- [ ] **Step 4: Gate:** full test run, site build, `node scripts/capture.mjs themes <6 sampled ids across groups>`, visual review of the page at desktop and 375.
- [ ] **Step 5: Commit** `feat: the shelf at 49, with folklore and clusters`.

---

## The block unit template (referenced by Tasks 18-22)

One task per block, sequential within its wave.

**Files per block:** Create or rewrite `registry/blocks/<slug>.tsx`; modify `site/src/data/blocks.ts`, the site blocks page import map, `registry/blocks/blocks.css` (structure-only additions), SKILL.md/README/AGENTS counts when the shelf count changes.

**Block steps:**
- [ ] **B1: Write the failing tests** (tests/components.test.tsx pattern): the block renders via react-dom/server without throwing, twice with identical output (SSR determinism), and its interactive compositions' names/roles assert per the block's spec line.
- [ ] **B2: Implement the block** per its spec section 2 entry: ui + icons + semantic HTML, deterministic inline data, a11y floor (landmarks, one h1, labeled controls, keyboard paths), `data-state` for async-looking states, no timers.
- [ ] **B3: Register:** BlockDoc entry, site import map, `npm run registry`, counts.
- [ ] **B4: Gate:** `npx tsc --noEmit && npx vitest run && npm run site:build`, then `node scripts/capture.mjs blocks <slug>` with exit 0 (no overflow) and the screenshots attached for review (focus visible, legible under all four extremes).
- [ ] **B5: Commit** `feat: <slug> block`.

### Task 18: W8 marketing blocks: landing (rebuild), bento, waitlist, prompt, versus
### Task 19: W9 editorial blocks: longread, feature, love, docs
### Task 20: W10 app blocks A: dashboard (rebuild), data-table (rebuild), settings (rebuild), onboarding
### Task 21: W11 app blocks B: sign-in (rebuild into the auth suite), chat, mail, status
### Task 22: W12 commerce and scheduling: pricing (rebuild), store, booking

Rebuilds keep slug, target path and exported component name (Review Focus 5). data-table absorbs the designed empty state; `empty-states` itself is untouched.

---

## Phase 3: release

### Task 23: program guard tests

**Files:**
- Modify: `tests/components.test.tsx` or create `tests/blocks.test.tsx`
- Test: itself

- [ ] **Step 1:** One parameterized test over ALL registry block items: each item's files exist, the block module's default/named export matches the registered name, targets are unchanged for the 7 pre-program slugs (snapshot the 0.2.0 values inline).
- [ ] **Step 2:** The double-SSR determinism test runs over every block, not only new ones. Run; fix any offender.
- [ ] **Step 3: Commit** `test: block registry and SSR determinism guards`.

### Task 24: W13 release

- [ ] **Step 1:** `node scripts/capture.mjs blocks <all 21>` and `themes <all 49>`; review artifacts; regenerate social and OG images via the existing scripts.
- [ ] **Step 2:** SKILL.md and AGENTS.md read-through as shipped agent guidance (three-group shelf story, 21 blocks, blurb-bearing meta); CHANGELOG.md entry; version 0.3.0 in package.json.
- [ ] **Step 3:** Full gate: tsc, vitest, build, site:build; `npm pack --dry-run` audit (no PROMPT.md, no .env, no docs/specs or docs/launch, no site source, no tests; size recorded in the task result); clean-install smoke in a scratch dir (`npx mitame --help`, MCP initialize reports 0.3.0, `npx mitame add` one new theme and one new block).
- [ ] **Step 4: Commit** `ship 0.3.0 with 49 themes and 21 blocks`, merge to main. STOP: `npm publish` and the push wait for the user's confirmation and OTP.

---

## Self-review record

Spec coverage: section 1 counts (Tasks 5-22), section 2 catalogue (unit lists match the spec's wave lists), section 3 pipeline (Tasks 1-3 + templates U1-U4/I1-I4), section 4 blocks (block template + Task 23), section 5 site and docs (Tasks 8, 17, 24), section 6 waves (task structure mirrors the 13 waves; W1 extras in Tasks 1-4 and 6), section 7 risks (distinctness in I4 review, live-main rule in integration merge steps, pins in Task 3, captures in Task 4). Type consistency: THEMES/themePath/blurb/PINNED_PAIRS/capture CLI named once and referenced. Proportion: templates carry the detail; wave tasks instantiate.
