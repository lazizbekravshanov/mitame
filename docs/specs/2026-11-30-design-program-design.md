# The 0.3.0 design program: 32 themes and 20 page blocks

Status: draft for review. Written 2026-11-30 after a six-agent inspiration sweep (83
evidenced directions) plus a first-hand browser pass over recent.design, dark.design and
awwwards, then revised the same day after a four-lens adversarial review (repo fit,
catalogue coherence, program feasibility, consumer; 4 blockers and 34 should-fix findings
folded in). The user approved the catalogue on 2026-11-30: a mix of themes and page
designs, published to npm as 0.3.0 and to the docs site.

## 1. What ships

- 32 new themes, taking the shelf from 17 to 49.
- 20 page blocks: 14 new and 6 rebuilt. The existing `empty-states` block stays untouched
  and keeps shipping, so the gallery ends at 21 blocks; it is not counted as one of this
  program's designs.
- The themes page regrouped for 49 themes with a new Folklore shelf, the blocks gallery
  grown to 21, and a one-line committed description per theme flowing into meta.json, the
  MCP and llms.txt (at 49 themes, ids alone stop being discoverable).
- One npm release, 0.2.0 to 0.3.0, at the end.
- 52 designs total (32 themes, 14 new blocks, 6 rebuilt blocks).

Main is a continuously published channel: the shadcn CLI resolves
`lazizbekravshanov/mitame/<item>` from registry.json and sources on the default branch, so
every wave that merges is live for shadcn users immediately, while `npx @lazizbekio/mitame`
users lag until 0.3.0. Consequence, carried as a gate rule: a wave may only merge items
that are COMPLETE and installable; no half-built theme or block ever lands on main.

Non-goals: no new runtime dependencies, no new components (blocks compose the existing 13
plus registry/icons, which the CLI already wires in), no motion library, no remix shelf, no
Figma round-trip inside this program (section 4 records the deviation), no mitame check
work.

## 2. The catalogue

Evidence per direction lives in the sweep record (session scratchpad
`design-sweep/catalogue-draft.md` and `tasks/w61lbg8mk.output`). Each one-liner below now
carries its distinguishing line against its nearest shipped neighbor, because distinctness
is the product and the wave reviewer's first check. Two sweep directions were cut during
review: orchid (no motif survived scrutiny against aurora, milk and clay's lavender
ground) and the original chrome id (renamed, below).

### Eras (6 new, timeline 7 to 13 entries)

| id | year | one line, with the neighbor line |
|---|---|---|
| module | 1977 | cassette futurism: beige hardware panels, amber LED readouts, rocker-switch weight. Terminal is the screen; module is the enclosure around it |
| cube | 1989 | NeXTSTEP: deep gradient-lit bevels and tight Helvetica, a rendered-3D machine. Against bevel's flat 2x1px edges and platinum's graphite: cube's bevels are deeper, lit, and its dark mode goes dock-black with chiseled faces |
| homepage | 1998 | Web 1.0: tiled background, Times-stack type, beveled card and field borders, and link colors that visit purple (blocks render real anchors; components get the bevel vocabulary) |
| gloss | 2006 | Web 2.0: OPAQUE candy gradients, wet-floor reflection below elements, starburst saturation in 2006 oranges, greens and magentas, zero backdrop blur. Aqua is translucent pinstriped OS chrome; gloss is the web that copied it badly and loudly |
| flatland | 2014 | flat/Material: borderless white, one saturated accent, elevation shadows only (the timeline's largest hole, 2012 to 2026) |
| glow | 2021 | the Linear look, and its signature is restraint: hairline borders, ONE soft radial ambient in the ground, no glow on content ever. Neon lights the controls; glow refuses to |

### Folklore (7, a NEW site group): the beloved dev palettes, interpreted, never ported

| id | source aesthetic | one line |
|---|---|---|
| cocoa | Catppuccin | candy-pastel accents on warm dark cocoa, rounded and cozy |
| floe | Nord | flat arctic blue-greys, icy accents, no gradients anywhere |
| moss | Everforest | low-contrast forest greens on warm bark, woodland calm |
| briar | Rose Pine | dusty rose, pine and old gold on faded charcoal |
| fang | Dracula | near-black purple with saturated cartoon accents |
| rainfall | Tokyo Night | indigo night rain, accents like neon on wet asphalt (muted where neon glows) |
| groove | Gruvbox | 70s earth terminal: paper-bag browns, olive, mustard, burnt orange |

Renames from the approved draft, both forced by review: grove became moss (grove and
groove were one letter apart as permanent CLI commands in the same wave) and frost became
floe (Frost is literally the name of Nord's own palette group, which broke this section's
hygiene rule; aurora elsewhere in the catalogue coincides with another Nord group name but
is not the Nord theme, and CREDITS.md must not imply it is).

Interpretation, concretely, not as a vibe: each folklore design note lists which
relationships it keeps (hue families, temperature, contrast strategy) and every shipped
hex must differ visibly from the source's published values, re-derived in oklab rather
than copied and nudged. Ids, marketing copy and tokens never use the source names;
CREDITS.md gains an "inspired by" section naming each source project and license.

### Styles (19 new, shelf 10 to 29), grouped for wave batching

Print and paper: riso (fluorescent overprint inks, visible misregistration; color IS the
texture where paper is quiet stock), broadsheet (newsprint: condensed gothic heads, column
rules, one red), folio (the loud editorial spread: display serif at heavy weight,
high-contrast hairline rules, numbered mono captions; paper is the quiet book, folio is
the fashion magazine; no drop caps, which are structural), archive (museum catalog:
uppercase letter-spaced micro-mono on existing labels, boxed hairline frames, manila
ground, corner ticks drawn as background gradients; decorative pseudo-content stays
glyph-level, never words), swiss (red black white, exposed grid, flush-left
grotesk type; systematic where brutalist is loud).

Material and light: mercury (opaque specular liquid metal: mirror gradients, hard
highlights; liquid is translucent blurred glass, platinum is flat OS gray; renamed from
chrome to clear three collisions), aurora (soft mesh-gradient atmosphere behind calm
untouched panels), vapor (DARK retro-futurist: pink/cyan axis, chrome-lit type, scanline
artifacts; its horizon motif is horizontal rules tightening toward an edge, not a
perspective grid, which would be structural), solar (warm LIGHT theme: golden-hour color
temperature on calm opaque surfaces, no retro kitsch; vapor's opposite pole), milk (flat
milky pastel: NO inset shadows anywhere, borderless cream surfaces, dessert hues doing the
separating; clay models form with double shadows, milk refuses modeling).

Dark and mood: velvet (monochrome luxury: near-black plus gold ONLY, hairline everything,
high polish, no texture), abyss (darkness as material: the deepest ground on the shelf,
accents tiny and rare like creatures in black water, heavy vignette; rainfall is a city,
abyss is a trench), academia (bookish warm dark: oxblood surfaces, parchment light mode,
candle gold, visible texture; velvet without the polish and with a library), gothic
(blackletter display on clean modern layout, headlines only; the font/display token names
a blackletter stack with serif fallback, the site preview loads an OFL blackletter
webfont, and the theme docs say bring your own, since a zero-dependency library ships no
font files).

Playful and functional: candy (saturated toy primaries, sticker-edge outlines, bouncy
motion tokens; clay is quiet pastel cushions, candy is loud), dial (hardware
skeuomorphism as material: brushed-metal fills, machined edges via border and shadow,
stitched borders; no literal knobs, which are structural), transit (signage greens and
blues as fills, pill radii on buttons, tabs and toasts, bold high-x-height sign type,
directional hairline rules; the numbered-pill demo belongs in a block, not the theme),
eink (grayscale reader calm with a real gray ramp, soft reading type, zero motion via
motion tokens, thick focus outlines; system is 1-bit dither and inversion, eink is
continuous-tone paper; also the contrast gate's showcase), steel (the built artifact to
blueprint's drawing OF one: solid opaque surfaces, Carbon-flavored density, zero radius,
functional blue as fill not ink, no ground ruling, no annotation layer).

Every theme obeys the layering contract: material only (color, shadow, border, radius,
type, token space and motion, glass), via `:where([data-theme])` in `@layer components`,
never layout or structure. The flagged motifs above already state their achievable forms.

### Page blocks (20 designs, gallery ends at 21)

Rebuilt (6, slugs keep resolving): landing (full dark-glow marketing page: hero, logo
strip, features, proof, CTA band, footer), dashboard (KPI row with deltas, area chart,
filterbar, activity table), data-table (full CRUD loop: faceted filterbar, bulk actions,
row drawer, create/edit form, delete confirm, designed empty state), sign-in (the auth
suite: split-panel login with themed visual panel, signup, OTP input, reset), pricing
(adds comparison table and FAQ accordion), settings (adds team members table with roles
and invites, billing meters, integrations grid).

What "rebuilt" honestly means: the CLI copies source into user projects and never touches
existing files, so installed copies are frozen; nobody gets silent upgrades. The
guarantee is that slugs keep resolving, target paths and exported component names stay
the same, and an explicit re-add with overwrite swaps in the new page wholesale, which is
the user's choice. empty-states stays exactly as shipped.

New (14): chat (AI thread; streaming is STATIC deterministic markup, the last assistant
bubble carries `data-state="streaming"` with a CSS-only indicator, no timers, no mutating
text, a comment marking where real token appends go), bento (asymmetric proof grid, cells
as mini demos), docs (three-column: nav tree, prose with callouts and tabbed code, sticky
TOC), onboarding (wizard with stepper, invite step, checklist), status (uptime bars,
incident timeline, changelog feed; same no-fake-async rule as chat), booking (availability
calendar, slot column, timezone picker, confirm card), store (product detail with gallery
and buy box, plus grid list), mail (three-pane density showcase), love (testimonial
masonry wall), waitlist (single-viewport capture with counter), prompt (AI landing,
prompt-box hero, suggestion chips), versus (comparison matrix, migration CTA), longread
(editorial narrative landing, pull quotes), feature (magazine article page, showcase
partner for folio and broadsheet).

Kanban is deliberately absent: the sweep found negative demand evidence.

## 3. Theme pipeline, per theme

Deliverables, in order:

1. A design note (10 to 20 lines, in the wave task, not committed): palette intent, motif
   inventory, what the theme does to button primary, card, switch, dialog and focus ring,
   both mode stories, and the named nearest neighbors with the distinguishing line (gloss
   names aqua AND aero; eink names system AND paper; cube names bevel and platinum;
   section 2's lines are the floor, the note sharpens them).
2. `tokens/<id>.json`, hand-authored: shape `{collection, modes: ["light","dark"], tokens:
   [{name, type, values}]}` covering color/*, glass/*, radius/*, space/*, text/*, font/*
   AND motion/* (every existing file has motion tokens; build-tokens maps them specially,
   and eink's zero-motion signature lives exactly there). `$source` says "authored in
   repo, 0.3.0 design program"; `$colors` is optional credit (precedent: sumi.json).
3. BOTH theme maps: `scripts/build-tokens.ts` THEMES (id to era directory) and
   `cli/registry.ts` THEMES (id to era/id path). The CLI's init/add/list, the MCP
   get_theme, build-registry.ts and build-meta.ts all resolve through the second map, and
   tests/cli.test.ts asserts the two maps match. W1 may unify them into one exported
   source first, which is the better fix; until then every theme edits both.
4. `npm run tokens` (the wave creates `registry/themes/folklore/` before the first
   folklore run; build-tokens writes with writeFileSync and does not mkdir), then
   `registry/themes/<dir>/<id>.css`, hand-written material rules with the head-comment
   convention. Placement: module and cube in `vintage/`, homepage and gloss in `y2k/`,
   flatland and glow in `now/`, the folklore seven in `folklore/`, the nineteen styles in
   `styles/`.
5. Shelf and site entries, all test-enforced: `site/src/lib/theme.ts` THEMES (with the new
   one-line description field this program adds, and group "Folklore" for the seven),
   `site/src/pages/themes.astro` (eras entry with year, or the styles/folklore section),
   `site/src/styles/site.css` (@import for the theme AND a `[data-theme="<id>"]
   .wallpaper` rule; two separate assertions in tests/site.test.ts),
   `skills/mitame/SKILL.md` (must name every theme id; its "17 themes" prose counts go
   stale and are test-checked), README.md and AGENTS.md counts (regex-checked against the
   tree by the counts-in-prose test).
6. `npm run registry` and `npm run meta` regenerate registry.json and meta.json from the
   maps in step 3.
7. Gates: `npx tsc --noEmit`, `npx vitest run`, `npm run build`, `npm run site:build`.
   The contrast test pins the enforced pair count (currently
   `expect(enforced.length).toBe(1530)` in tests/contrast.test.ts); this program replaces
   the single pin with a per-theme expected-pair-count table in its first theme wave, so
   "never lose a passing pair" is enforced per theme and each wave's delta is a reviewed
   number, not a hand-bumped total. The lightningcss prefix rule stands (`-webkit-` twin
   first, standard last; tests/build-parity.test.ts). Forced colors is automatic BY
   ARCHITECTURE for a contract-honoring theme (base's forced-colors rules are
   [data-theme]-prefixed and outrank zero-specificity theme rules); the reviewer's
   contract check is what protects it, not a per-theme test.

Figma provenance, the recorded deviation: the convention is that Figma owns tokens, and
the repo asserts it in four places that would become false (the generated tokens.css
header hardcodes "(Figma)", build-tokens.ts's top comment, AGENTS.md's generated-files
table, and the themes page lede). W1 makes the generator read provenance from `$source`
and updates the other three texts; pushing the 32 token files back into Figma collections
is recorded follow-up work, not silently dropped.

## 4. Page block pipeline, per block

1. `registry/blocks/<slug>.tsx`, composing `registry/ui` components, `registry/icons`
   (the established pattern; the CLI wires icon files into the install) and semantic HTML.
   No new dependencies, no fetch calls, no timers, deterministic inline demo data. Styling
   beyond components goes through `registry/blocks/blocks.css` patterns with data-slot
   attributes, structure-only, in `@layer components`; blocks are theme-neutral.
2. A `BlockDoc` entry in `site/src/data/blocks.ts`, the site blocks section's import and
   map entry, and whatever the preview island needs.
3. A registry item via `npm run registry`, matching the existing blocks' wiring, plus the
   SKILL.md/README/AGENTS count updates the test suite enforces.
4. Accessibility floor: landmarks, one h1, labeled controls, keyboard-operable, focus
   managed per the 0.2.0 lessons, works at 375px.
5. Gates: tsc, vitest, site build, and the capture artifact: a small playwright script
   (same family as scripts/build-social.mjs and record-eras.mjs, using the repo's existing
   playwright-core devDependency) renders each block at 375px and desktop under the four
   extreme themes (system, liquid, brutalist, eink) in both modes and writes screenshots
   the wave reviewer must actually look at. Pass criteria: no horizontal overflow, no
   invisible focus, no illegible pairing. jsdom cannot gate layout, so this artifact is
   the mechanism, not a vibe check.

## 5. Site and docs surfaces

- W2 (folklore) carries its own minimal rendering, not deferred: the "Folklore" group in
  theme.ts, ThemeSwitcher and TimeMachine extended to render a third group, a plain
  folklore section in themes.astro reusing the styles-grid markup, and
  `site/src/lib/docs-md.ts` changed to render theme groups generically instead of its two
  hardcoded Eras/Styles filters (as written it would silently drop folklore from llms.txt
  and dist/docs while the headline claims 49 themes). A new test asserts llms.txt names
  every theme id, mirroring the SKILL.md check, so no group can ship invisible again.
- The site wave (W7) does the real rework: the era timeline interleaves its 6 new entries
  (module 1977 now opens the shelf, so the system entry's "The first one" title and the
  page's "from 1984 to 2026" description are rewritten, and the years-as-spacing formula
  is retuned for 13 denser stops; nothing currently maxes the clamp, that claim was wrong),
  Folklore gets its designed shelf between Eras and Styles, Styles renders its 29 in the
  four catalogue clusters, and the page stays static and light (no per-theme iframes
  without lazy loading).
- Theme descriptions: the one-liners become a committed field in theme.ts, flowed through
  build-meta.ts into meta.json, MCP list_items and the llms.txt theme lines, so an agent
  choosing among 49 themes reads a line, not an id.
- The blocks gallery grows per block wave through blocks.ts; the release wave does a final
  read-through of SKILL.md and AGENTS.md as shipped agent guidance (three-group shelf
  story, 21 blocks).
- OG and social images regenerate via the existing scripts in the release wave.

## 6. Waves

Thirteen waves. Theme waves are restructured per review: per-theme implementation units
run in PARALLEL (design note, tokens/<id>.json, registry/themes/<dir>/<id>.css: disjoint
files, safe to parallelize), then ONE integration step per wave edits the shared files
(both THEMES maps, theme.ts, themes.astro, site.css, SKILL.md, counts) and runs the
generators once, then the family-level adversarial reviewer judges the whole family
(distinctness first), then one repair round, then the gate. Block waves run the Track A
shape as before (implementer, reviewer, repair, gate). One branch per wave off main,
merged when green; every merged item complete and installable (section 1).

1. W1 eras: module, cube, homepage, gloss, flatland, glow. Also: unify the two THEMES
   maps if cheap, the provenance fixes (section 3), and the per-theme contrast pin table.
2. W2 folklore: cocoa, floe, moss, briar, fang, rainfall, groove. Also: the minimal
   folklore rendering and docs-md generic groups (section 5), `folklore/` directory.
3. W3 print: riso, broadsheet, folio, archive, swiss
4. W4 material and light: mercury, aurora, vapor, solar, milk
5. W5 dark and mood: velvet, abyss, academia, gothic
6. W6 playful and functional: candy, dial, transit, eink, steel
7. W7 site: themes page rework for 49, timeline copy rewrites, spacing retune, theme
   descriptions flowed to meta/MCP/llms.txt
8. W8 marketing blocks: landing, bento, waitlist, prompt, versus
9. W9 editorial blocks: longread, feature, love, docs
10. W10 app blocks A: dashboard, data-table, settings, onboarding
11. W11 app blocks B: sign-in suite, chat, mail, status
12. W12 commerce and scheduling blocks: pricing, store, booking
13. W13 release: block-capture rerun across all 21, social images, CHANGELOG, version
    0.3.0 everywhere it is read, tarball audit (no PROMPT.md, no .env, no internal docs,
    size reported as a reviewed number), clean-install smoke (`npx mitame --help`, MCP
    initialize reporting 0.3.0, one theme and one block add), SKILL.md and AGENTS.md
    read-through, npm publish held for the user's confirmation (their OTP, as 0.2.0).

Wave reviewers check, at minimum: each theme against its design note and named neighbors,
the material contract (:where, layer, prefix order, no structure), both modes, the
per-theme contrast delta, and for blocks the capture screenshots, keyboard traversal, and
the no-fake-async rule.

## 7. Risks

- **Dilution.** 32 themes risks sameness. The neighbor lines now live in the catalogue
  itself, the design note sharpens them, families are reviewed together, and anything the
  reviewer cannot tell apart at a glance bounces with its line rewritten first.
- **Contrast gate collisions with soft aesthetics.** moss, academia, eink and milk all
  want quiet somewhere. The AGENTS.md rule governs: read what the checker measures, be
  quiet in surfaces and borders, never in ink pairs, never by gaming the pair list.
- **Trademark and name hygiene.** Folklore ships original ids (floe and moss exist
  because review caught two violations) and oklab-rederived palettes; sources are
  credited in CREDITS.md only.
- **The live main channel.** Half-landed work is installable the moment it merges
  (section 1). The complete-items-only gate rule is the mitigation, and wave branches
  keep incomplete work off main entirely.
- **Program length.** Thirteen waves is weeks of wall-clock. Waves merge independently;
  the program can pause after any wave with main green and the site ahead of npm.
- **Tarball and site growth.** Both reported as reviewed numbers in their gates (the
  0.2.0 tarball was 118.1 kB; the release gate prints the new size and the themes page
  stays static).

## 8. After this spec

The writing-plans skill turns this into the implementation plan (per-wave task lists with
verification steps). Waves then run as reviewed workflows. The npm publish at the end is
the user's confirmation.
