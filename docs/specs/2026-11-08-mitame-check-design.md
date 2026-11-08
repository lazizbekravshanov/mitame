# mitame check: deterministic hostile-interaction probes

Status: draft for review. Written 2026-11-08, revised the same day after a four-lens
adversarial review (feasibility, false positives, repo fit, agent consumer; 9 blockers and
27 should-fix findings folded in).

## 1. Context and evidence

The agentic lab study (2026-11-06, 21 agents: 5 field sweeps, 6 blind two-arm builds, blind
inspectors, a critic, adversarial scoring) produced one headline: every one of the six builds
passed its own acceptance tests and axe, yet every one shipped a major defect that only shows
up under real interaction.

- b1 and b2: an error message inserted on blur shifted the layout, so the click aimed at the
  submit button landed elsewhere. Lost 4 out of 4 times.
- b5 and b6: data deleted in one tab resurrected when another tab wrote its stale in-memory
  state back to storage.
- b4: a toast rendered above a modal dialog but was inert, so its action button swallowed
  clicks without responding.
- b2, b3, b5, b6: after a state-changing action, focus dropped to body, stranding keyboard
  users.
- b3: tab switches pushed history entries, so Back walked through every tab click instead of
  leaving.

axe caught none of these, because none of them is a static-markup defect. They are defects of
the page under hostile interaction, and nothing in a frontend agent's standard toolkit probes
for them. That is the gap this tool fills.

Decisions already made with the user:

- Shape 1: a CLI subcommand, `npx mitame check <url>`, inside the package agents already
  install. Not a CI action, not an MCP-first tool.
- Architecture C: a zero-config core of generic invariant probes, plus optional declared
  targets that deepen specific probes.
- Scope: six generic probes plus cross-tab in v1. Build-parity has its interface designed here
  but ships in v1.1.

## 2. Goals and non-goals

Goals:

- An agent points the check at its running dev server mid-build and learns about the defect
  class its tests cannot see, in one command with zero config.
- Findings are deterministic: same page, same flags, same findings. Trust is the product.
  The precise contract, including what falls outside it, is in section 7.
- Every finding carries evidence (what was done, what was observed) and a fix hint in plain
  words an agent can act on.
- A full default run on a typical dev page takes one to three minutes. The check is a
  verification step, not a watcher; it is honest about costing minutes, not seconds.

Non-goals:

- No re-implementation of axe or any static accessibility audit. The check assumes axe exists
  and probes only what axe cannot.
- No scores, grades, or benchmarks.
- No hosted service and no MCP as the primary channel (the study scored both against).
- No crawling. The check visits exactly the URLs it is given.
- No visual regression testing.
- No auth flows. Pages behind login are out of scope for v1.
- No pointer-only activation in v1: focus-after-interaction exercises keyboard activation.
  Controls reachable only by pointer are recorded as out of scope (section 12).

## 3. CLI surface

```
npx mitame check <url> [url...]
  --json               machine output on stdout (section 7); human output moves to stderr
  --storage-key <k>    enable the cross-tab probe on storage key k (repeatable; the probe
                       runs once per key, fresh context each, reported per key)
  --probe <ids>        comma-separated subset of probe ids; a leading ! excludes instead
                       (--probe '!history-pollution' runs everything else)
  --list-probes        print each probe id, one line of what it checks, whether it needs a
                       flag, and its cap, then exit 0
  --ignore <fp>        demote the finding with this fingerprint to info (repeatable; see
                       section 7 for fingerprints)
  --timeout <ms>       per-interaction budget, default 5000. A probe's wall-clock bound is
                       its cap times this value; truncation is always by count, never time
  --allow-remote       permit non-local URLs (see safety below)
```

`check --help` includes the probe id list. Reserved for v1.1 and parsed from day one:
`--build <command>` and `--serve <dir|command>` (build-parity, section 6.8). In v1 the
presence of either flag always exits 2 with a "build-parity ships in the next release"
message, regardless of what else was requested. An agent that asked for parity must never get
exit 0 while parity silently did not run.

Exit codes:

- 0: ran, no major findings.
- 1: ran, at least one major finding.
- 2: could not run (no browser, URL unreachable, non-local URL without --allow-remote,
  invalid flags, v1.1 flags present). Minor and info findings alone never affect the exit
  code.

Safety: probes click buttons and delete storage keys. That is fine against a dev server and
hostile against production. By default the check only accepts URLs whose host is localhost,
127.0.0.1, [::1], or ends in .localhost or .test. Anything else requires `--allow-remote` and
prints a one-line warning of what the probes will do.

## 4. Browser resolution

mitame ships `deps: {}` and that does not change. The check resolves a browser at runtime, in
this order:

1. Driver library: `playwright-core` or `playwright` resolved from the host project. The CLI
   is ESM under NodeNext, so resolution is
   `createRequire(import.meta.url).resolve(name, { paths: [process.cwd()] })` and the resolved
   path is imported through `pathToFileURL` so it also works on Windows.
2. If no driver library resolves, exit 2 with the exact remedy:
   `npm i -D playwright && npx playwright install chromium`.
3. Browser executable, tried in order: the newest chromium in Playwright's cache directory
   (`~/Library/Caches/ms-playwright` on macOS, `~/.cache/ms-playwright` on Linux,
   `%USERPROFILE%\AppData\Local\ms-playwright` on Windows), then `channel: "chrome"` (system
   Chrome). If neither exists, exit 2 with the same remedy.

Compilation: `playwright-core` is already a devDependency (types and integration tests),
imported in source with `import type` only. The runtime import is dynamic and guarded, so the
built CLI loads and prints the remedy even when no driver is installed. Verified during
review: this compiles cleanly under the repo's NodeNext, strict, verbatimModuleSyntax
settings.

## 5. Harness and determinism

The harness owns everything probes share:

- One browser process per run. Each probe gets a fresh browser context and a fresh page load.
  No state leaks between probes.
- Fixed viewport 1280x800 for all probes except viewport-375, which uses 375x812 with mobile
  emulation.
- Probes run sequentially in a fixed order (the order of section 6). Element discovery within
  a probe is document order. No randomness anywhere, no sampling.
- Truncation is by count only. Every probe declares its caps; the probe exercises exactly the
  first N discovered elements and reports both discovered and probed counts. Wall-clock never
  decides what gets probed. The per-interaction `--timeout` bounds a single interaction; an
  interaction that exceeds it is recorded as a deterministic per-element timeout entry at that
  element's index, and the probe moves to the next element.
- Settle measures steady state, not stillness, because animations stay enabled (layout-shift
  defects live in transitions, so freezing them would blind the probes that matter most):
  - page loads: the load event has fired and `document.fonts.ready` has resolved;
  - network: no finishable request in flight for 500ms, counting only requests started after
    the interaction (or load) being settled; WebSocket, EventSource, and requests older than
    the interaction are excluded, so an open SSE stream or a polling loop cannot hold settle
    hostage. When no request starts within 150ms of an interaction, the idle confirmation is
    skipped entirely;
  - layout: two comparison frames with no DOM mutations and no interactive-element rect
    change, where rect reads happen on the two comparison frames only (never continuously),
    and elements whose computed animation or transition has been running since load are
    excluded from the rect comparison, so a pulsing CTA or spinner cannot hold settle hostage
    either;
  - animation quiescence for the elements a probe is about to interact with:
    `getAnimations()` on those elements must be finished or idle, bounded by the cap, so an
    overlay that is inert-until-animated is not probed mid-transition;
  - cap: 10s. Hitting the cap records WHY (which element kept moving, which request stayed
    open) on the probe result.
- The harness collects `pageerror` and console error events across the whole run, dedupes
  them by first-line message text, and reports each unique message once as a single info
  finding carrying an occurrence count and the set of probes it appeared under. These
  findings sit outside the determinism contract (section 7) and print after the summary in
  human output, so majors always lead.
- Probe isolation: a probe that throws internally becomes a single info finding carrying the
  error; the remaining probes still run.

## 6. Probe specifications

Severity rubric used throughout: **major** means a user action is lost, state corrupts, or
content becomes unreachable or invisible. **minor** means measurable degradation with a
workaround. **info** means an observation or a probe that could not complete. Each probe
defines named invariants; a finding's fingerprint is built from the probe id, the invariant
id, and its evidence selectors (section 7).

### 6.1 click-integrity (zero-config, cap: 10 field-target pairs)

The b1/b2 defect: blur-triggered layout shift eats an aimed click.

- Discovery: visible focusable fields (input, textarea, select, [contenteditable]), each
  paired with the nearest following interactive element (button, link, [role=button]) in
  document order within the same form, or the nearest in the viewport when no form wraps it.
- Method, per pair (fresh load each):
  1. Settle, record the pre-focus rects of all interactive elements.
  2. Focus the field, type one character ("x"), settle.
  3. Re-measure the target T's rect now, after typing has settled. This is the aim point: a
     shift caused by typing itself (autocomplete opening, a floating label, a character
     counter) is NOT blamed on blur.
  4. Click at that aim point with a fixed 60ms press (mousedown, 60ms, mouseup), which models
     a real aimed press and pins the timing. Blur fires on mousedown; the defect shifts
     layout between mousedown and mouseup.
  5. Injected capture listeners record the mousedown target and the mouseup target separately
     (via `event.composedPath()[0]`, surviving shadow DOM retargeting). The mouseup target is
     reported as where the click landed; the click event's own target (often a common
     ancestor when down and up targets differ) is recorded separately in evidence.
- Invariants:
  - `lost-click` (major): T's settled rect moved between steps 3 and a post-blur re-measure,
    AND the press landed outside T. Both conditions, so a transient reflow that lands anyway
    is not a major.
  - `persistent-shift` (minor): after blur settles, some interactive element's rect differs
    from its PRE-FOCUS rect (step 1) by more than 8px. Measuring against pre-focus, not
    pre-blur, means a combobox closing back to its original layout reports nothing; only a
    persistent insertion (the validation-message defect) fires.
  - `intercepted` (info): T never moved but the press landed on an overlay element anchored
    to the focused field (a descendant of the element referenced by the field's aria-controls
    or aria-owns, or a role=listbox opened during typing). That is normal autocomplete
    behavior, reported as an observation only.
- Evidence: field selector, T selector, T's rect at aim time and after blur, mousedown and
  mouseup target selectors.
- Fix hint: reserve space for validation messages (fixed-height message slot or an aria-live
  region with min-height) so blur never moves controls.

### 6.2 focus-after-interaction (zero-config, caps: one reachability pass + 20 activations)

The focus-drop defect: after a state-changing action, focus lands on body.

- Pass 1, reachability (one load): walk Tab through the page recording the focus order, with
  cycle detection (stop on revisiting the first stop or after 200 presses). Elements inside
  roving-tabindex composites (role=toolbar, tablist, menu, listbox, radiogroup) are exempt
  from reachability findings, since exposing one tab stop is their correct design. An
  interactive element outside those composites that never receives focus is reported once as
  info (adjacent to axe territory, so never more than info).
- Pass 2, activation (fresh load per element): discovery is visible buttons,
  [role=button], summary, and input[type=submit or button], activated up to the cap. Plain
  a[href] is excluded: links nearly always navigate and contribute no signal for a full load
  each. Activation is `element.focus()` followed by one key: Space for role=button and
  native buttons (deterministic choice; ARIA requires both keys, the probe picks one and says
  so), Enter for summary and submit inputs. Settle. If activation navigated away, record info
  and move on.
- Invariant `focus-drop` (major): after a DOM-mutating activation, `document.activeElement`
  is body, null, or an element with no visible rect. When the activated element was removed
  (a delete button), focus must have been moved somewhere deliberate.
- Evidence: activated element selector, what mutated (summary of added and removed nodes),
  where focus ended up.
- Fix hint: after removing or hiding the focused element, move focus explicitly to the
  logical next control or the region heading.

### 6.3 overlay-integrity (zero-config, caps: 15 discovery candidates, 5 overlays exercised)

The b4 defect: things painted in the top layer above a modal that are inert.

- Discovery, in order of preference, capped at 15 candidates tried: non-destructive signals
  first (`popovertarget`, `commandfor`, `aria-haspopup`, `aria-controls` pointing at a dialog
  element), then buttons activated once each on fresh loads to observe whether a visible
  `dialog[open]`, `:popover-open`, or `[role=dialog]` appears. Activation discovery can fire
  destructive buttons on a dev page; the candidate cap bounds that, discovery order is
  document order, and tried vs discovered counts are reported.
- Method, per overlay (fresh load each): open the overlay, settle (including animation
  quiescence for the overlay subtree).
- Invariants, when the overlay is a native modal (`dialog:modal` matches):
  - `top-layer-inert` (major, the b4 trap): enumerate top-layer elements (open popovers and
    dialogs) whose top-layer order places them ABOVE the modal. For each visible interactive
    element inside such a layer: a press at its center must reach it. If `elementsFromPoint`
    stacking shows it painted above the backdrop but the press resolves to the dialog or the
    element is inert, the toast-above-modal trap is proven.
  - Elements BELOW the modal's backdrop produce NO finding. A modal making the rest of the
    page inert is correct native behavior, not a defect; flooding correct pages with findings
    here is the fastest way to lose trust.
  - `modal-trap` (major): the modal contains no focusable element, or BOTH Escape AND an
    identifiable close control fail to close it. A close control is a focusable element
    inside the overlay whose accessible name case-insensitively contains close, dismiss, or
    cancel, or that carries aria-label close. Both escape paths must fail before the page is
    called trapped.
- Non-modal overlays (plain popovers, consent banners, persistent panels) trap nothing: the
  page around them stays interactive. They produce no trap findings. For them the probe only
  checks `covered-control` (minor): a visible interactive element inside the overlay whose
  center hit-tests to a different element after settle, re-checked once after a fixed frame
  count so a still-animating layer is not misreported.
- Scope honesty: this probe detects misdelivered and inert-blocked presses. It cannot detect
  a click that is delivered to an element whose handler is broken or missing; listener
  enumeration is not generically observable. That limitation is stated in the probe's
  --list-probes line.
- Evidence: opener selector, overlay selector, the painted-but-inert element, what the press
  actually reached, top-layer order observed.
- Fix hint: render toasts and other actionable overlays inside the open modal's subtree (a
  modal makes everything outside it inert regardless of paint order), or close the modal
  before showing them.

### 6.4 history-pollution (zero-config, cap: 15 controls, single load)

The b3 defect: in-page state clicks push history entries and trap Back.

- Setup: an init script instruments `history.pushState` and `history.replaceState` to count
  calls and record whether each call changed location (pathname, search, or hash).
- Method: one fresh load. Record `history.length`. Click each discovered control (role=tab,
  buttons with aria-pressed or aria-expanded, [role=switch]; anchors with a real href are
  excluded, links are allowed to navigate) in document order, settling after each.
- Invariants:
  - `silent-push` (minor): pushes that changed nothing about the location. State that is not
    URL-addressable does not belong in history entries. Fix hint: use replaceState, or keep
    the state out of history.
  - `routed-state` (info): pushes that DID change the location. URL-addressable tabs are a
    designed pattern, not a defect; the observation is reported so the agent can confirm it
    is intentional, and the fix hint explicitly does NOT recommend replaceState here.
  - `back-trap` (major): evaluated ONLY when the measured push delta is greater than zero
    (on a fresh single-entry history, back() is a legitimate no-op; calling that a trap would
    fire on every clean page). After one `history.back()`: within the settle window, none of
    popstate, hashchange, navigation, or a history.length or state change occurred, OR an
    instrumented re-push immediately followed the popstate. Location string comparison is
    never the observable; same-URL state entries honor Back without changing location.
- Evidence: the clicked controls, push counts split by location-changing or not,
  history.length before and after, what the back call produced.

### 6.5 storage-blocked-boot (zero-config, single load)

Storage access throws in real contexts: blocked site data ("block all cookies"), sandboxed
iframes, third-party storage partitioning, and quota denial. (Modern private windows provide
working ephemeral storage, so they are not the motivating case.)

- Method: one fresh context with an init script, installed before any page script runs, that
  redefines `localStorage` and `sessionStorage` as accessors throwing
  `new DOMException("The operation is insecure.", "SecurityError")` (the name real blocked
  contexts throw, which apps catch by name) and makes `indexedDB.open` throw the same way.
  `document.cookie` and CacheStorage stay live; a page that falls back to cookies passes this
  probe, and that boundary is stated in the probe's description.
- Invariants:
  - `blank-boot` (major): the page renders no meaningful content (document.body has neither
    visible text nor a visible interactive element).
  - `interaction-throw` (minor): content rendered, but one click on the first interactive
    element produced an unhandled exception.
- Evidence: body text length, count of visible interactive elements, captured exceptions.
- Fix hint: wrap every storage read and write in try/catch with an in-memory fallback; the
  page must boot with storage unavailable.

### 6.6 viewport-375 (zero-config, single load)

The content-box overflow defect at phone width.

- Method: one fresh load at 375x812 with mobile emulation. Settle.
- Invariants:
  - `no-viewport-meta` (major, checked first): without a usable
    `<meta name="viewport">`, Chromium lays the page out at the 980px fallback and every
    other check here passes vacuously while the page is unusable on a phone. Detected by
    comparing `document.documentElement.clientWidth` to the device width. When this fires,
    the remaining invariants are skipped and say so.
  - `page-overflow` (major): `document.scrollingElement.scrollWidth > innerWidth`.
  - `clipped-control` (major): a visible interactive element extends beyond [0, innerWidth],
    EXCEPT elements whose nearest scrollable ancestor scrolls horizontally by design
    (overflow-x auto or scroll with scrollWidth greater than clientWidth): carousels, chip
    strips, and wrapped tables are reachable by design and the page-overflow check already
    catches true page-level overflow. An element fully outside the viewport is focused first
    and re-measured; if focusing brings it into view (skip links and other focus-revealed
    controls) there is no finding, otherwise it reports `offscreen-control` (info).
  - `content-overflow` (minor): non-interactive content overflowing.
- Evidence: scrollWidth vs innerWidth, offending elements with rects and their scrollable
  ancestor status.
- Fix hint: box-sizing border-box on any slot that sets width plus padding, and prefer min()
  with the padding inside the computation.

### 6.7 cross-tab (requires --storage-key, runs once per key in a fresh context)

The b5/b6 defect: stale in-memory state writes deleted data back.

- Why targeted: knowing which storage key holds user data requires app knowledge the probe
  cannot infer. The agent that built the page knows the key; naming it costs one flag.
- Calibration (fresh context, per key): load the page with key k absent, settle, read k. If
  the page auto-initializes k, record the initialized value. This distinguishes resurrection
  from legitimate default re-initialization: when a deleted key is re-created with a value
  equal to the cold-boot default, that is an app doing the right thing (deleted means unset
  means default), and it must not be called a resurrection.
- Method (fresh context, two pages A and B on the URL, both settled): read the baseline value
  of k in A. Remove k via B's realm (`localStorage.removeItem(k)`, which fires a real storage
  event in A, exactly as a second tab would). Bring A to front with `bringToFront` (which
  fires real focus and visibility events; no synthetic dispatches, they do not change
  `document.visibilityState` and prove nothing). Click the first discovered state control in
  A (the discovery selector of 6.4), settle, check k. Then bring B to front (a real blur of
  A, a second common persist trigger), settle, check k again.
- Invariants:
  - `resurrection` (major): k reappears with the baseline value AND the calibration showed
    the page does not auto-initialize k to that value.
  - `default-reinit` (info): k reappears with the baseline value but calibration showed that
    value is the cold-boot default; indistinguishable from correct behavior, reported as an
    observation with the calibration evidence.
  - `wrong-key` (info): k never existed at baseline; the flag probably names the wrong key,
    said plainly.
- False-negative honesty: many apps persist only on specific actions. When k stays absent
  through both triggers, the probe's result says which triggers were exercised, so a silent
  pass is never mistaken for proof.
- Evidence: key name, calibration value, baseline value, values after each trigger (all
  truncated to 120 chars).
- Fix hint: subscribe to the storage event and reconcile before any write, or write
  read-modify-write against current storage instead of persisting a long-lived snapshot.

### 6.8 build-parity (v1.1, interface designed now)

The lightningcss defect class: dev styles that silently vanish in the minified production
build.

- Flags: `--build <command>` runs the project's production build; `--serve <dir>` serves the
  given directory on an ephemeral port (built-in static server), or `--serve <command>` runs
  a serve command and waits for its port.
- Method (v1.1): load the dev URL and the built URL, match elements by `data-slot` where
  present and by structural path otherwise, and diff a fixed list of computed properties
  known to be minifier casualties: backdrop-filter, filter, box-shadow, outline, border,
  appearance, mask, clip-path.
- Invariant: a property with a non-initial computed value in dev has a non-initial computed
  value in prod.
- v1 behavior: either flag present always exits 2 with "build-parity ships in the next
  release" (section 3).

## 7. Output

Human output (default, on stdout; moves to stderr under --json): grouped by URL, then by
probe. Each finding prints its severity, its fingerprint, one sentence of what happened
INCLUDING the key evidence selectors, and the fix hint below it. Info findings and deduped
console errors print after the summary line, so majors always lead and the output is
actionable straight from a transcript without a --json re-run. Worked example:

```
mitame check http://localhost:5173/

click-integrity  1 major (9 discovered, 9 probed)
  MAJOR  click-integrity/lost-click @ input[name=email] -> button[type=submit]
    The press aimed at button[type=submit] landed on p.error-message after blur
    moved the button 44px down.
    fix: reserve space for the validation message so blur never moves the button.

summary: 1 major, 0 minor, 2 info        exit 1
  INFO  console-error "Warning: each child should have a key" (x31, during
        click-integrity, focus-after-interaction)
```

`--json` emits exactly one object on stdout on EVERY exit path. Happy path:

```json
{
  "mitameCheck": 1,
  "urls": ["http://localhost:5173/"],
  "probes": [
    { "id": "click-integrity", "url": "http://localhost:5173/", "status": "ran",
      "discovered": 9, "probed": 9, "findings": 1 },
    { "id": "cross-tab", "url": "http://localhost:5173/", "status": "skipped",
      "reason": "no --storage-key" }
  ],
  "findings": [
    {
      "probe": "click-integrity",
      "invariant": "lost-click",
      "fingerprint": "click-integrity/lost-click/input[name=email]/button[type=submit]",
      "severity": "major",
      "url": "http://localhost:5173/",
      "what": "The press aimed at the submit button landed on the error message after blur shifted the form.",
      "evidence": {
        "field": "input[name=email]",
        "target": "button[type=submit]",
        "targetAtAim": { "x": 420, "y": 312, "w": 96, "h": 40 },
        "targetAfterBlur": { "x": 420, "y": 356, "w": 96, "h": 40 },
        "mousedownTarget": "input[name=email]",
        "mouseupTarget": "p.error-message",
        "clickEventTarget": "form"
      },
      "fix": "Reserve space for the validation message so blur never moves the button."
    }
  ],
  "summary": { "major": 1, "minor": 0, "info": 0 },
  "elapsedMs": 84120
}
```

Exit-2 paths emit an error object instead, with stable codes an agent can branch on without
string-matching prose: `no-browser`, `unreachable`, `non-local`, `invalid-flags`,
`not-implemented`:

```json
{ "mitameCheck": 1,
  "error": { "code": "no-browser", "message": "...",
             "remedy": "npm i -D playwright && npx playwright install chromium" } }
```

Fingerprints: `probe-id/invariant-id/evidence-selectors`, deterministic by construction.
`--ignore <fingerprint>` demotes exactly that finding to info, so an agent in a
check-fix-recheck loop can acknowledge one accepted or disputed finding without dropping a
whole probe and the coverage that comes with it.

Determinism contract: for a run in which every probe has status "ran" (no per-element
timeouts, no settle caps hit), everything except `elapsedMs` is byte-identical across runs
against the same page. Console and pageerror info findings sit outside the contract (they are
normalized: first line only, deduped, sorted, occurrence-counted). A run with any timeout or
settle cap is flagged in both outputs as not comparable, loudly: a dedicated info finding
plus a non-zero `summary.timeouts` field.

## 8. Repo integration

Verified against the tree as it stands after 0.2.0:

- New top-level `checks/` directory beside `cli/`: `checks/harness.ts`,
  `checks/resolve-browser.ts`, `checks/report.ts`, one file per probe under `checks/probes/`,
  and `checks/index.ts` exporting the probe registry.
- CLI wiring: dispatch lives in `cli/index.ts` (not commands.ts, which holds init and add
  implementations). `check` dispatches to an async entry in `checks/` that runs its OWN
  `parseArgs` over the check option set (storage-key with multiple true, timeout, probe,
  json, allow-remote, list-probes, ignore with multiple true) and owns the 0/1/2 exit
  mapping itself. The existing single strict global parseArgs and the catch-all
  `process.exitCode = 1` in cli/index.ts must not see check's flags or swallow its exit 2
  contract, so flag parsing becomes per-subcommand.
- Build: `tsconfig.cli.json` changes rootDir to "." and outDir to "dist" with include
  ["cli", "checks"] (adding checks/ under the current rootDir "cli" fails with TS6059).
  cli/index.ts keeps emitting to dist/cli/index.js, so the bin path and the
  `endsWith(join("dist","cli"))` root detection both survive; checks/ lands at dist/checks/.
  `checks` also joins tsconfig.json's include so `npm run typecheck` covers every probe file.
  No change to the package `files` field; dist/ already ships.
- `package.json`: `dependencies` stays `{}`. playwright-core is already in devDependencies.
- Docs: `scripts/build-docs.ts` and `site/src/lib/docs-md.ts` gain a second, non-component
  page kind: a hand-authored markdown body for the check, written to `dist/docs/check.md` and
  linked from `llmsTxt()` in docs-md.ts (that function generates the llms.txt body;
  site/src/pages/llms.txt.ts is only the Astro route). `tests/docs.test.ts` asserts on
  build-docs output and is updated for the new page. `skills/mitame/SKILL.md` and `AGENTS.md`
  gain a short "verify your build" section.
- CI: `.github/workflows/ci.yml` gains an `npx playwright install chromium` step (with the
  ms-playwright cache) so the integration tests and the determinism test always run in CI
  against a pinned chromium. Locally and in prepublishOnly, browser-dependent tests skip with
  a loud one-line message when the resolver finds no browser, so `npm publish` stays runnable
  anywhere while CI keeps the real coverage.
- The MCP server does not change in v1. A thin `check` tool wrapper is a v1.1 candidate,
  after the CLI proves itself.

## 9. Error handling

- URL unreachable or not http(s): exit 2, one plain sentence (plus the JSON error object
  under --json), no stack trace.
- No driver library or no browser executable: exit 2 with the exact install command.
- Non-local URL without `--allow-remote`: exit 2 explaining the safety rule.
- A single interaction exceeding `--timeout`: a deterministic per-element timeout entry at
  that element's index; the probe continues with the next element, and the run is flagged as
  outside the determinism contract (section 7).
- Page crashes or navigates to about:blank mid-probe: info finding with what was observed;
  remaining probes still run on fresh loads.

## 10. Testing

The kit tests itself red-green, the same way the Track A wave proved its fixes:

- `tests/fixtures/checks/`: THREE pages per defect class. A deliberately broken page
  reproducing the study defect in miniature, a clean twin, and a legitimate-pattern twin
  exercising the correct pattern nearest the invariant (a combobox that reflows on blur, a
  routed tab bar that pushes URL-changing entries, a carousel and a skip link at 375, a
  non-modal consent banner, a key that re-initializes to its default). Every probe must fire
  on broken, stay silent on clean, and stay below major on the legitimate twin; false
  positives regress CI exactly the way missed defects do.
- Vitest setup: the repo's global config is environment jsdom with tests/setup.ts patching
  DOM prototypes at module scope, which cannot host browser-launching tests. The config gains
  a second project entry for `tests/checks/**` with environment node and its own setup file
  that starts and stops the static fixture server. The existing jsdom project is untouched.
- Determinism test: run the full check twice against the fixture set; the two JSON outputs
  must match byte for byte after dropping `elapsedMs` (fixtures are quiet pages where every
  probe reaches status "ran", which is exactly the contract's domain).
- Unit tests: CLI parsing including the exclusion and ignore forms, severity mapping,
  fingerprint construction, browser resolution order (mocked filesystem), the localhost-only
  URL rule, console dedup normalization.
- End-to-end during development (not committed): the six study builds under the session
  scratchpad are the validation corpus; the check must find the known majors in b1 through
  b6.
- Dogfood: a script target runs the check against the built docs site.

## 11. Risks and mitigations

Re-derived from the tightened invariants above, not asserted:

- **Flakiness is fatal.** Mitigations: count-based truncation, steady-state settle with
  animation and long-lived-request exclusions, fresh loads per interaction, the determinism
  test in CI, and the explicit not-comparable flag on any run that hit a timeout.
- **False positives on legitimate patterns.** Mitigations now live in the invariants
  themselves: aim points measured after typing, minors measured against pre-focus layout,
  interceptions by field-anchored overlays as info, routed tabs as info with correct advice,
  no findings below a modal backdrop, trap checks only on actual modals with two escape
  paths required to fail, carousel and skip-link exemptions at 375, calibration before
  calling resurrection. The legitimate-pattern fixture twins enforce all of this in CI, and
  `--ignore` with per-finding fingerprints gives a precise escape hatch that never costs a
  whole probe.
- **Discovery misses the defect.** Caps and heuristics can skip the one broken element.
  Mitigations: caps are reported, never silent; discovered vs probed counts tell the agent
  what was not exercised; pointer-only controls are stated out of scope rather than silently
  skipped.
- **Browser resolution fails in exotic setups.** Mitigation: three-step fallback plus an
  exact remedy string; exit 2 is loud, precise, and machine-readable under --json.
- **Runtime surprises agents.** A default run is one to three minutes (roughly 35 fresh
  loads at a realistic settle floor). The docs say so, --list-probes shows per-probe caps,
  and --probe lets an agent run one probe in seconds while iterating on a fix.

## 12. Later (recorded, not promised)

build-parity (6.8), an MCP `check` tool wrapper, `--reporter` formats (GitHub annotations),
a `--quiet` or severity-threshold flag for transcript hygiene, pre-probe state setup beyond
what a URL encodes (a dialog already open, a populated list), pointer-only activation for
focus-after-interaction, a `data-mitame-ignore` element attribute as a source-level
alternative to --ignore, probe packs contributed per framework, and running the fixture
corpus as a public regression suite other tools can cite.
