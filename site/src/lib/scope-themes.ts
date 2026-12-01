/*
 * The site nests a preview of one theme inside a page set in another, and a
 * shipped theme rule like `:where([data-theme="aqua"]) .mi-button` matches
 * every button below an aqua element, including the buttons of a mercury
 * preview inside an aqua page. Where the two rules tie on specificity the later
 * file wins, so the page theme leaks into the preview.
 *
 * The shipped files stay as they are; an install has one theme per page. On the
 * site, each theme file is loaded inside
 *
 *   @scope ([data-theme="<id>"]) to ([data-theme]:not([data-theme="<id>"]))
 *
 * so its rules stop at the first nested element that names another theme.
 *
 * Selectors inside @scope are relative to the scope root unless they mention
 * :scope, so `:where([data-theme="aqua"]) .x` would look for a second aqua
 * element below the root and match nothing. Every selector is rewritten from
 * `:where([data-theme="<id>"]` to `:where(:scope[data-theme="<id>"]`, which
 * keeps its zero specificity and pins the theme compound to the root itself.
 * A selector that does not start with that compound throws, because it would
 * otherwise drop out silently.
 *
 * @keyframes are lifted out of the scope to the top of the layer; their names
 * are global either way, and a keyframes rule inside @scope is not something
 * every engine agrees on yet.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Plugin } from "vite";

type Node = { text: string } | { prelude: string; children: Node[] };

/* Removes comments, leaving strings alone, so a quote inside a comment cannot
   open a string and a brace inside a string cannot open a block. */
function stripComments(css: string): string {
  let out = "";
  for (let i = 0; i < css.length; i++) {
    const c = css[i]!;
    if (c === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end === -1 ? css.length : end + 1;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== c) j += css[j] === "\\" ? 2 : 1;
      out += css.slice(i, j + 1);
      i = j;
    } else out += c;
  }
  return out;
}

/* A small block parser: statements end at `;`, blocks open at `{`, both only
   outside strings and parentheses. */
function parse(css: string): Node[] {
  let i = 0;
  const block = (): Node[] => {
    const nodes: Node[] = [];
    let buf = "";
    let parens = 0;
    while (i < css.length) {
      const c = css[i++]!;
      if (c === '"' || c === "'") {
        let j = i;
        while (j < css.length && css[j] !== c) j += css[j] === "\\" ? 2 : 1;
        buf += css.slice(i - 1, j + 1);
        i = j + 1;
      } else if (c === "(") {
        parens++;
        buf += c;
      } else if (c === ")") {
        parens--;
        buf += c;
      } else if (parens > 0) {
        buf += c;
      } else if (c === ";") {
        if (buf.trim()) nodes.push({ text: `${buf.trim()};` });
        buf = "";
      } else if (c === "{") {
        const prelude = buf.trim();
        buf = "";
        nodes.push({ prelude, children: block() });
      } else if (c === "}") {
        break;
      } else buf += c;
    }
    if (buf.trim()) nodes.push({ text: buf.trim() });
    return nodes;
  };
  return block();
}

const serialize = (nodes: Node[], indent = ""): string =>
  nodes
    .map((n) =>
      "text" in n
        ? `${indent}${n.text}\n`
        : `${indent}${n.prelude} {\n${serialize(n.children, `${indent}  `)}${indent}}\n`,
    )
    .join("");

/* Splits a selector list at its top level commas. */
function splitSelectors(prelude: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of prelude) {
    if (ch === "(" || ch === "[") depth++;
    if (ch === ")" || ch === "]") depth--;
    if (ch === "," && depth === 0) {
      parts.push(cur);
      cur = "";
    } else cur += ch;
  }
  parts.push(cur);
  return parts.map((p) => p.trim().replace(/\s+/g, " "));
}

/* Rewrites every style rule under `nodes` to pin its theme compound to the
   scope root, and moves every @keyframes into `keyframes`. */
function rewrite(nodes: Node[], id: string, keyframes: Node[], file: string): Node[] {
  const from = `:where([data-theme="${id}"]`;
  const to = `:where(:scope[data-theme="${id}"]`;
  const out: Node[] = [];
  for (const n of nodes) {
    if ("text" in n) {
      out.push(n);
    } else if (/^@keyframes\b/.test(n.prelude)) {
      keyframes.push(n);
    } else if (n.prelude.startsWith("@")) {
      // @media, @supports, @starting-style: conditions, not selectors.
      out.push({ prelude: n.prelude, children: rewrite(n.children, id, keyframes, file) });
    } else {
      const selectors = splitSelectors(n.prelude).map((s) => {
        if (!s.startsWith(from)) {
          throw new Error(`${file}: "${s}" does not start with ${from}, so it cannot be scoped to the theme`);
        }
        return to + s.slice(from.length);
      });
      out.push({ prelude: selectors.join(",\n"), children: rewrite(n.children, id, keyframes, file) });
    }
  }
  return out;
}

/**
 * Returns a theme file's CSS with its component rules scoped to its own
 * subtree. `readImport` resolves the file's `@import` of its token sheet, which
 * is inlined unscoped: tokens only ever match the theme element itself.
 */
export function scopeTheme(id: string, css: string, readImport: (path: string) => string, file = id): string {
  const keyframes: Node[] = [];
  const out: Node[] = [];
  for (const n of parse(stripComments(css))) {
    if ("text" in n) {
      const imp = n.text.match(/^@import\s+["']([^"']+)["'];$/);
      if (!imp) throw new Error(`${file}: unexpected top level statement "${n.text}"`);
      out.push(...parse(stripComments(readImport(imp[1]!))));
    } else if (n.prelude === "@layer components") {
      const body = rewrite(n.children, id, keyframes, file);
      const scope = `@scope ([data-theme="${id}"]) to ([data-theme]:not([data-theme="${id}"]))`;
      out.push({ prelude: n.prelude, children: [...keyframes.splice(0), { prelude: scope, children: body }] });
    } else {
      throw new Error(`${file}: "${n.prelude}" sits outside @layer components`);
    }
  }
  return serialize(out);
}

/* site.css imports each theme as ../../../registry/themes/<dir>/<id>.css. */
const THEME_IMPORT = /@import\s+"((?:\.\.\/)+registry\/themes\/[a-z0-9-]+\/([a-z0-9-]+)\.css)";/g;

/**
 * Inlines every theme file that site.css imports, scoped. It runs before
 * Tailwind, which then sees plain CSS where the theme imports were.
 */
export function scopeThemeImports(siteCss: string, siteCssPath: string, onFile: (path: string) => void = () => {}): string {
  return siteCss.replace(THEME_IMPORT, (_, rel: string, id: string) => {
    const path = join(dirname(siteCssPath), rel);
    onFile(path);
    return scopeTheme(id, readFileSync(path, "utf8"), (imp) => {
      const tokens = join(dirname(path), imp);
      onFile(tokens);
      return readFileSync(tokens, "utf8");
    }, path);
  });
}

/** The Vite plugin. It must come before tailwindcss() in the plugin list. */
export function scopeThemes(): Plugin {
  return {
    name: "mitame:scope-themes",
    enforce: "pre",
    transform(code, id) {
      const path = id.split("?")[0]!;
      if (!path.endsWith("/site/src/styles/site.css")) return null;
      return { code: scopeThemeImports(code, path, (f) => this.addWatchFile(f)), map: null };
    },
  };
}
