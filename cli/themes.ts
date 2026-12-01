/** The one source of theme ids: each id maps to its era directory under
 * registry/themes/. cli/registry.ts derives its file paths from it and
 * scripts/build-tokens.ts re-exports it for the generators, so adding a
 * theme here is the only map edit a new theme needs. */
export const THEMES: Record<string, string> = {
  aqua: "y2k",
  liquid: "now",
  platinum: "vintage",
  brutalist: "styles",
  urban: "styles",
  paper: "styles",
  terminal: "styles",
  neon: "styles",
  sumi: "styles",
  bevel: "vintage",
  linen: "y2k",
  pixel: "styles",
  clay: "styles",
  blueprint: "styles",
  notebook: "styles",
  system: "vintage",
  aero: "y2k",
  module: "vintage",
  cube: "vintage",
  homepage: "y2k",
  gloss: "y2k",
  flatland: "now",
  glow: "now",
  cocoa: "folklore",
  floe: "folklore",
  moss: "folklore",
  briar: "folklore",
  fang: "folklore",
  rainfall: "folklore",
  groove: "folklore",
  riso: "styles",
  broadsheet: "styles",
  folio: "styles",
  archive: "styles",
  swiss: "styles",
  mercury: "styles",
  aurora: "styles",
  vapor: "styles",
  solar: "styles",
  milk: "styles",
  velvet: "styles",
  abyss: "styles",
  academia: "styles",
  gothic: "styles",
  candy: "styles",
  dial: "styles",
  transit: "styles",
  eink: "styles",
  steel: "styles",
};

/** A theme's path under registry/themes/, without extension. */
export const themePath = (id: string): string => {
  const dir = THEMES[id];
  if (!dir) throw new Error(`Unknown theme "${id}". Add it to THEMES in cli/themes.ts.`);
  return `${dir}/${id}`;
};
