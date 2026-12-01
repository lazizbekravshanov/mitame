// One source of truth for the site's theme + mode, shared by every island.
// The <head> script in Base.astro applies the saved values before first paint.
import { useEffect, useState } from "react";

export const THEMES = [
  { id: "system", group: "Eras", era: "Vintage", year: "1984", ready: true, blurb: "The original Macintosh in one bit black and white, where depth comes from dither patterns and selection inverts." },
  { id: "platinum", group: "Eras", era: "Vintage", year: "1997", ready: true, blurb: "Mac OS 8 and 9: flat gray, 1px black outlines, hard shadows, square corners and a graphite dark mode." },
  { id: "aqua", group: "Eras", era: "Y2K", year: "2001", ready: true, blurb: "Lickable gel buttons, pinstripes, yellow help tags and smoky notifications, with a midnight dark mode." },
  { id: "aero", group: "Eras", era: "Y2K", year: "2009", ready: true, blurb: "Glossy glass, saturated sky blues and wet highlights on every control, Vista by way of a stock photo." },
  { id: "liquid", group: "Eras", era: "Now", year: "2026", ready: true, blurb: "Frosted glass with a bright rim light, deep soft shadows and one glossy gel shine on the primary button." },
  { id: "brutalist", group: "Styles", era: "Brutalist", year: "loud", ready: true, blurb: "Thick black outlines, hard offset shadows, zero radius and flat color, with buttons that slam into their own shadow." },
  { id: "urban", group: "Styles", era: "Urban", year: "night", ready: true, blurb: "Streetwear: near black with a scanline grain, acid green accent, heavy uppercase type and monospace sticker tags." },
  { id: "paper", group: "Styles", era: "Paper", year: "printed", ready: true, blurb: "Warm off white stock, serif headings over a quiet sans, clay accent and ink hairlines, like a well set document." },
  { id: "terminal", group: "Styles", era: "Terminal", year: "phosphor", ready: true, blurb: "Monospace everything, bracketed buttons, inverted selection, scanlines and a blinking caret, amber on paper in light mode." },
  { id: "neon", group: "Styles", era: "Neon", year: "city", ready: true, blurb: "Deep violet black with magenta and cyan glow, blurred halos and a switch that actually glows when it is on." },
  { id: "sumi", group: "Styles", era: "Sumi", year: "ink", ready: true, blurb: "Japanese spatial minimalism: gaps either hairline fine or room sized, cut square corners and one vermilion seal per component." },
  { id: "bevel", group: "Eras", era: "Vintage", year: "1995", ready: true, blurb: "Gray chrome with raised and sunken 2px borders, a gradient title strip and a dotted focus rectangle." },
  { id: "linen", group: "Eras", era: "Y2K", year: "2012", ready: true, blurb: "Woven linen behind the glass, stitched edges, glossy pill controls and letterpress labels." },
  { id: "pixel", group: "Styles", era: "Pixel", year: "arcade", ready: true, blurb: "8 bit: hard pixel borders, no antialiasing, a four colour ramp and controls that push down two pixels when pressed." },
  { id: "clay", group: "Styles", era: "Clay", year: "soft", ready: true, blurb: "Claymorphism: puffy rounded shapes, pastel ground and soft double shadows inside and out, so everything looks pressable." },
  { id: "blueprint", group: "Styles", era: "Blueprint", year: "drafted", ready: true, blurb: "Technical drawing: cyan lines on navy, a millimetre grid behind everything and dimension ticks on the focused control." },
  { id: "notebook", group: "Styles", era: "Notebook", year: "drawn", ready: true, blurb: "Hand drawn: uneven borders, a ruled page, marker highlights and controls that look sketched in pencil." },
  { id: "module", group: "Eras", era: "Vintage", year: "1977", ready: true, blurb: "The 1977 beige enclosure around the screen: molded plastic keycaps that travel, a rocker switch that snaps, olive label tape, and amber lamps that only glow at night." },
  { id: "cube", group: "Eras", era: "Vintage", year: "1989", ready: true, blurb: "NeXTSTEP 1989: gradient lit chisel bevels, charcoal hardware, tight Helvetica, and a dock black dark mode with lighter machined faces." },
  { id: "homepage", group: "Eras", era: "Y2K", year: "1998", ready: true, blurb: "The 1998 personal homepage: a tiled ground, Times type, table cell bevels and links that turn purple once visited." },
  { id: "gloss", group: "Eras", era: "Y2K", year: "2006", ready: true, blurb: "Opaque candy buttons in juice orange, apple green and magenta, each standing on its own wet floor reflection." },
  { id: "flatland", group: "Eras", era: "Now", year: "2014", ready: true, blurb: "Flat 2014: white sheets with no borders, one indigo, and shadows that do all the separating." },
  { id: "glow", group: "Eras", era: "Now", year: "2021", ready: true, blurb: "The restrained dark look of 2021 developer tools: hairline borders, one soft glow in the page ground, and none on the content." },
  { id: "cocoa", group: "Folklore", era: "Cocoa", year: "cozy", ready: true, blurb: "Milky pastel candy on warm dark cocoa, rounded and cozy with nothing that glares." },
  { id: "floe", group: "Folklore", era: "Floe", year: "arctic", ready: true, blurb: "Flat arctic blue greys with icy accents, matte and opaque everywhere, cold and calm with no gloss or glow." },
  { id: "moss", group: "Folklore", era: "Moss", year: "woodland", ready: true, blurb: "Low contrast forest greens on warm bark and oat beige, woodland calm that is gentle on the eyes." },
  { id: "briar", group: "Folklore", era: "Briar", year: "dusky", ready: true, blurb: "Dusty rose, pine green and old gold on faded plum charcoal, a wine bar after close." },
  { id: "fang", group: "Folklore", era: "Fang", year: "spooky", ready: true, blurb: "Near black purple with loud flat cartoon accents, playful spooky and poppy." },
  { id: "rainfall", group: "Folklore", era: "Rainfall", year: "wet", ready: true, blurb: "An indigo city after the rain, where the blue accent reads like a sign reflected in wet asphalt and nothing glows." },
  { id: "groove", group: "Folklore", era: "Groove", year: "pressed", ready: true, blurb: "Mustard, burnt orange and olive inks printed flat on paper bag brown, warm in both modes." },
  { id: "riso", group: "Styles", era: "Riso", year: "overprint", ready: true, blurb: "Fluorescent pink and process blue overprinted on warm paper white, every texture painted with ink alone." },
  { id: "broadsheet", group: "Styles", era: "Broadsheet", year: "newsprint", ready: true, blurb: "Cool gray newsprint with condensed gothic headlines, serif columns, hairline rules and one press red." },
  { id: "folio", group: "Styles", era: "Folio", year: "glossy", ready: true, blurb: "The loud fashion spread, bright white gloss stock with a heavy display serif, full ink hairlines and one fuchsia lipstick mark." },
  { id: "archive", group: "Styles", era: "Archive", year: "filed", ready: true, blurb: "A museum catalog card in a drawer: typed metadata, hairline frames and corner ticks in warm gray on manila and bone, with one aniline violet stamp." },
  { id: "swiss", group: "Styles", era: "Swiss", year: "gridded", ready: true, blurb: "Red, black and white on an exposed grid, with hairline rules and flush left grotesk type doing all the work." },
  { id: "mercury", group: "Styles", era: "Mercury", year: "mirror", ready: true, blurb: "Opaque liquid metal, mirror gradient surfaces caught by hard white highlights, parted by machined dark seams, with chrome clipped headings." },
  { id: "aurora", group: "Styles", era: "Aurora", year: "drift", ready: true, blurb: "Pastel washes of mint, lilac and rose drift through the page ground while every panel stays calm, quiet and legible." },
  { id: "vapor", group: "Styles", era: "Vapor", year: "twilight", ready: true, blurb: "Pastel pink and cyan on deep twilight purple with chrome lit headings, faint scanlines and a ruled horizon, dreamy and crisp with no glow anywhere." },
  { id: "solar", group: "Styles", era: "Solar", year: "golden", ready: true, blurb: "Golden hour as an interface: cream and apricot surfaces, deep brown ink and one ember accent under long soft shadows." },
  { id: "milk", group: "Styles", era: "Milk", year: "creamy", ready: true, blurb: "Flat milk over cream where butter, strawberry, matcha and blueberry do all the separating, with pill shapes and not a shadow in sight." },
  { id: "velvet", group: "Styles", era: "Velvet", year: "midnight", ready: true, blurb: "The hotel bar at midnight: warm near black, champagne gold, hairline rules and slow fades, polished and empty." },
  { id: "abyss", group: "Styles", era: "Abyss", year: "sunken", ready: true, blurb: "The deep ocean trench: near total black lit only by a few tiny bioluminescent teal creatures." },
  { id: "academia", group: "Styles", era: "Academia", year: "candlelit", ready: true, blurb: "The library after dark, oxblood leather and candle gold on grained paper, and aged parchment with walnut ink by day." },
  { id: "gothic", group: "Styles", era: "Gothic", year: "blackletter", ready: true, blurb: "Blackletter headlines in ink and rubric red on a clean modern page." },
  { id: "candy", group: "Styles", era: "Candy", year: "toybox", ready: true, blurb: "Loud toy box plastic in blue, yellow, red and green, every fill wearing a thick sticker rim of its own hue, fat pill shapes, and motion that bounces past its stop." },
  { id: "dial", group: "Styles", era: "Dial", year: "machined", ready: true, blurb: "Matte brushed aluminum plates with machined edges, knurled toggle caps, a little stitched leather and one vermilion pointer, like a precision instrument panel." },
  { id: "transit", group: "Styles", era: "Transit", year: "wayfinding", ready: true, blurb: "Station signage in sign green and sign blue: solid color panels with bold white type, pill buttons, tabs and toasts, and hairline rules that run toward where you are going." },
  { id: "eink", group: "Styles", era: "Eink", year: "grayscale", ready: true, blurb: "Grayscale reader calm on paper white or true black, a real gray ramp, soft book serif reading type, zero motion, and one thick ink focus outline as the only loud thing." },
  { id: "steel", group: "Styles", era: "Steel", year: "plated", ready: true, blurb: "Solid matte gray plates with hairline seams, zero radius, and one engineering blue that only ever appears as a fill." },
] as const;
export const ERAS = THEMES.filter((t) => t.group === "Eras");
export const STYLES = THEMES.filter((t) => t.group === "Styles");
export const FOLKLORE = THEMES.filter((t) => t.group === "Folklore");
export type Theme = (typeof THEMES)[number];
export type ThemeId = Theme["id"];
export type Mode = "system" | "light" | "dark";

const EVENT = "mitame:theme";

function read(): { theme: ThemeId; mode: Mode } {
  const el = document.documentElement;
  return {
    theme: (el.dataset.theme as ThemeId) ?? "aqua",
    mode: (el.dataset.mode as Mode | undefined) ?? "system",
  };
}

function store(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // private mode or blocked storage: the choice just won't persist
  }
}

export function setTheme(theme: ThemeId) {
  document.documentElement.dataset.theme = theme;
  store("mitame-theme", theme);
  window.dispatchEvent(new Event(EVENT));
}

export function setMode(mode: Mode) {
  const el = document.documentElement;
  if (mode === "system") delete el.dataset.mode;
  else el.dataset.mode = mode;
  store("mitame-mode", mode === "system" ? null : mode);
  window.dispatchEvent(new Event(EVENT));
}

/**
 * The server renders SSR_DEFAULT and so does the first client render, so
 * hydration matches exactly. React 19 does not patch attribute mismatches, so
 * reading the saved theme during hydration would leave a stale selection in
 * the DOM. The real value lands in an effect right after mount.
 */
const SSR_DEFAULT: { theme: ThemeId; mode: Mode } = { theme: "aqua", mode: "system" };

export function useTheme() {
  const [state, setState] = useState(SSR_DEFAULT);
  useEffect(() => {
    const sync = () => setState(read());
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  return state;
}
