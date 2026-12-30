#!/usr/bin/env node
// Inventory the project's own visual system: which colors, type sizes, spacing,
// radii, shadows, z-indexes and motion values it actually uses, and which tokens it defines.
// State lives in ./up-design/system.json (JSON, so text compression never touches it).
//
// Usage (run from anywhere inside the project):
//   node inventory.mjs --write
//       Full scan; replaces the "inventory" key of system.json, keeps every other key.
//   node inventory.mjs --compare
//       Scan this run's in-scope files (same scope as scope.mjs) and report values the
//       stored inventory has not seen, plus exact token matches. Writes nothing.
//   node inventory.mjs --atmosphere density=7,variance=2,motion=3 --source inferred --basis "dashboard"
//       Store the atmosphere dials (1-10) in system.json, keeping every other key.
//   node inventory.mjs
//       Full scan, print only.
//
// Node.js 18+ built-ins only.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  STATE_DIR,
  flagValue,
  hasFlag,
  head,
  nowParts,
  printJson,
  projectRoot,
  toPosix,
} from "./_common.mjs";
import { computeScope, isUiFile, walkFiles } from "./scope.mjs";

const MAX_LOCATIONS = 3;

// Category -> property names (CSS and camelCase JS). Value goes through normalize().
const PROPS = {
  fontSize: ["font-size", "fontSize"],
  fontFamily: ["font-family", "fontFamily"],
  fontWeight: ["font-weight", "fontWeight"],
  spacing: [
    "padding",
    "padding-top",
    "padding-right",
    "padding-bottom",
    "padding-left",
    "padding-inline",
    "padding-block",
    "margin",
    "margin-top",
    "margin-right",
    "margin-bottom",
    "margin-left",
    "margin-inline",
    "margin-block",
    "gap",
    "row-gap",
    "column-gap",
    "padding",
    "paddingTop",
    "paddingRight",
    "paddingBottom",
    "paddingLeft",
    "margin",
    "marginTop",
    "marginRight",
    "marginBottom",
    "marginLeft",
    "rowGap",
    "columnGap",
  ],
  radius: ["border-radius", "borderRadius"],
  lineHeight: ["line-height", "lineHeight"],
  letterSpacing: ["letter-spacing", "letterSpacing"],
  maxWidth: ["max-width", "maxWidth"],
  shadow: ["box-shadow", "boxShadow"],
  zIndex: ["z-index", "zIndex"],
};
const PROP_TO_CATEGORY = new Map(
  Object.entries(PROPS).flatMap(([cat, names]) => names.map((n) => [n, cat])),
);
const PROP_RE = new RegExp(
  `(?<![\\w-])(${[...PROP_TO_CATEGORY.keys()].sort((a, b) => b.length - a.length).join("|")})\\s*:\\s*((?:(?!,\\s*[A-Za-z-]+\\s*:)[^;{}\\n])+)`,
  "g",
);
const TOKEN_RE = /(?<![\w-])(--[\w-]+)\s*:\s*([^;{}\n]+)/g;
// SCSS / Less variables count as tokens in preprocessor files only ($x in JS is a template or jQuery, @x is an at-rule).
const PRE_TOKEN_RE = /(?<![\w-])([$@][\w-]+)\s*:\s*([^;{}\n]+)/g;
const PRE_FILE_RE = /\.(?:scss|sass|less)$/i;
const STYLE_FILE_RE = /\.(?:css|pcss|scss|sass|less)$/i;
const ALIAS_RE = /^var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)$/;
// shadcn v3 stores colors as bare HSL channels: `--primary: 221.2 83.2% 53.3%`.
const CHANNELS_RE =
  /^-?[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%(?:\s*\/\s*[\d.]+%?)?$/;
const BREAKPOINT_RE =
  /\(\s*(?:(?:min|max)-width\s*:|width\s*[<>]=?)\s*([\d.]+)(px|em|rem)\s*\)/g;
const DARK_RE =
  /\.dark\b|\[data-(?:theme|mode)\s*[~|^$*]?=\s*["']?dark|prefers-color-scheme:\s*dark|\[class[~*^$]?=["']?dark/i;
const LIGHT_RE =
  /:root|\bhtml\b|\bbody\b|@theme|\[data-(?:theme|mode)\s*[~|^$*]?=\s*["']?light/i;
const HEX_RE =
  /(?<![\w&])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g;
const COLOR_FN_RE =
  /\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\([^)]*\)/gi;
// A hex string compared against (`theme === "#fff"`, `case "#fff":`) is a value being tested, not a style, so it is not a color literal and never gets swapped.
const COMPARED_HEX_RE =
  /(?:[!=]==?\s*|\bcase\s+)["'`]#[0-9a-fA-F]{3,8}["'`]|["'`]#[0-9a-fA-F]{3,8}["'`]\s*[!=]==?/g;
const NOT_COLOR_CONTEXT =
  /\b(?:href|to|id|src|htmlFor|for)\s*=\s*["'{]*\s*["']?#/;
const MOTION_LINE = /\b(?:transition|animation|duration|easing|ease)\b/i;
const DURATION_RE = /(?<![\w.#-])(\d*\.?\d+)(ms|s)\b/g;
const EASING_RE =
  /cubic-bezier\([^)]*\)|\bease-in-out\b|\bease-in\b|\bease-out\b|\blinear\(|\blinear\b|\bease\b|\bspring\b/g;

/** Canonical form so equal values compare equal: lowercase hex, collapsed spaces, no !important, no quotes. */
function normalize(value) {
  return value
    .replace(/!important/gi, "")
    .replace(/[,;]\s*$/, "")
    .replace(/^["'`]|["'`]$/g, "")
    .replace(/\s+/g, " ")
    .replace(/#[0-9a-fA-F]{3,8}\b/g, (h) => h.toLowerCase())
    .trim();
}

/** `221.2 83.2% 53.3%` -> `hsl(221.2 83.2% 53.3%)` so a token compares equal to the literal written in code. */
function channelsToHsl(value) {
  return CHANNELS_RE.test(value) ? `hsl(${value})` : value;
}

/** Rule selector stack at each brace, so a token knows if it sits in :root, .dark, @theme or a media query. */
function scopeSnapshots(text) {
  const snaps = [];
  const stack = [];
  let seg = 0;
  for (const m of text.matchAll(/[{};]/g)) {
    if (m[0] === "{")
      stack.push(
        text
          .slice(seg, m.index)
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .replace(/\s+/g, " ")
          .trim(),
      );
    else if (m[0] === "}") stack.pop();
    seg = m.index + 1;
    snaps.push([seg, stack.join(" > ")]);
  }
  return snaps;
}

function scopeAt(snaps, offset) {
  let lo = 0;
  let hi = snaps.length - 1;
  let out = "";
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (snaps[mid][0] <= offset) {
      out = snaps[mid][1];
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return out;
}

function toPx(n, unit) {
  return unit === "px" ? Number(n) : Number(n) * 16;
}

function parseAlpha(raw) {
  if (raw === undefined) return 1;
  const n = raw.endsWith("%") ? Number(raw.slice(0, -1)) / 100 : Number(raw);
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 1;
}

/** hex, rgb() and hsl() to [r,g,b,a] (alpha 0-1, comma or slash syntax, 4/8-digit hex); anything else (oklch, color-mix, named) is null: reported as unparsed, never guessed. */
function parseColor(value) {
  const v = value.trim().toLowerCase();
  let m = v.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
    if (h.length !== 6 && h.length !== 8) return null;
    const rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    return [...rgb, h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1];
  }
  m = v.match(
    /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/,
  );
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3]), parseAlpha(m[4])];
  m = v.match(
    /^hsla?\(\s*(-?[\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:\s*[,/]\s*([\d.]+%?))?\s*\)/,
  );
  if (m) {
    const h = ((Number(m[1]) % 360) + 360) % 360;
    const sat = Number(m[2]) / 100;
    const l = Number(m[3]) / 100;
    const f = (n) => {
      const k = (n + h / 30) % 12;
      return Math.round(
        255 *
          (l -
            sat * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))),
      );
    };
    return [f(0), f(8), f(4), parseAlpha(m[4])];
  }
  return null;
}

function contrast(a, b) {
  const lum = ([r, g, bl]) => {
    const f = (c) =>
      (c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bl);
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function isComment(line) {
  const t = line.trim();
  return (
    t.startsWith("//") ||
    t.startsWith("*") ||
    t.startsWith("/*") ||
    t.startsWith("<!--")
  );
}

function addTo(map, category, value, loc) {
  if (!value) return;
  const key = `${category}\u0000${value}`;
  let entry = map.get(key);
  if (!entry) {
    entry = { category, value, count: 0, locations: [] };
    map.set(key, entry);
  }
  entry.count++;
  if (entry.locations.length < MAX_LOCATIONS) entry.locations.push(loc);
}

// Tailwind neutral families (gray/slate/zinc/neutral/stone) used in utility classes; more than one is drift.
const NEUTRAL_RE =
  /(?<![\w-])(?:bg|text|border|ring|divide|fill|stroke|outline|placeholder|from|to|via)-(gray|slate|zinc|neutral|stone)-\d{2,3}(?![\w-])/g;

// Icon packages, grouped by family. More than one family across package.json and imports is drift.
const ICON_FAMILIES = [
  ["lucide", /^lucide(-[\w]+)?$/],
  ["heroicons", /^@heroicons\//],
  ["react-icons", /^react-icons(\/|$)/],
  ["tabler", /^@tabler\/icons/],
  ["phosphor", /^(@phosphor-icons\/|phosphor-react)/],
  ["fontawesome", /^@fortawesome\//],
  ["material", /^(@mui\/icons-material|material-symbols|@material-symbols\/)/],
  ["remix", /^(remixicon|@remixicon\/)/],
  ["radix-icons", /^@radix-ui\/react-icons$/],
  ["feather", /^(feather-icons|react-feather)$/],
  ["bootstrap-icons", /^bootstrap-icons$/],
];
const IMPORT_RE = /(?:from\s+|require\(\s*|import\s+)["']([^"']+)["']/g;
const iconFamily = (pkg) =>
  ICON_FAMILIES.find(([, re]) => re.test(pkg))?.[0] ?? null;

function declaredIconFamilies(root) {
  try {
    const pkg = JSON.parse(
      readFileSync(path.join(root, "package.json"), "utf8"),
    );
    const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    return [...new Set(names.map(iconFamily).filter(Boolean))].sort();
  } catch {
    return [];
  }
}

function summarize(map) {
  return [...map.entries()]
    .map(([family, e]) => ({ family, count: e.count, locations: e.locations }))
    .sort((a, b) => b.count - a.count || a.family.localeCompare(b.family));
}

/** Scan files; returns { literals: Map, tokens: [{name,value,loc,scope,alias_of?}], neutrals: Map, icons: Map }. Values using var() are tokens in use, not literals; a pure alias resolves one level. */
function scan(root, files) {
  const literals = new Map();
  const tokens = [];
  const aliases = [];
  const neutrals = new Map();
  const icons = new Map();
  const bump = (map, key, loc) => {
    const e =
      map.get(key) ?? map.set(key, { count: 0, locations: [] }).get(key);
    e.count++;
    if (e.locations.length < MAX_LOCATIONS) e.locations.push(loc);
  };
  for (const rel of files) {
    let text;
    try {
      text = readFileSync(path.join(root, rel), "utf8");
    } catch {
      continue;
    }
    const lines = text.split(/\r?\n/);
    const snaps = STYLE_FILE_RE.test(rel) ? scopeSnapshots(text) : null;
    const lineStart = [0, ...[...text.matchAll(/\n/g)].map((m) => m.index + 1)];
    lines.forEach((line, i) => {
      if (isComment(line) || line.length > 2000) return;
      const loc = `${rel}:${i + 1}`;
      const tokenSpans = [];

      const tokenRes = PRE_FILE_RE.test(rel)
        ? [TOKEN_RE, PRE_TOKEN_RE]
        : [TOKEN_RE];
      for (const re of tokenRes) {
        for (const m of line.matchAll(re)) {
          const plain = normalize(m[2]);
          const value = channelsToHsl(plain);
          const format = value !== plain ? "channels" : undefined;
          const scope = snaps ? scopeAt(snaps, lineStart[i] + m.index) : "";
          const alias = value.match(ALIAS_RE);
          if (alias) aliases.push({ name: m[1], alias: alias[1], loc, scope });
          else if (
            value &&
            !value.includes("var(") &&
            !/^[$@][\w-]+$/.test(value)
          )
            tokens.push({
              name: m[1],
              value,
              loc,
              scope,
              ...(format && { format }),
            });
          tokenSpans.push([m.index, m.index + m[0].length]);
        }
      }
      const inToken = (idx) => tokenSpans.some(([a, b]) => idx >= a && idx < b);

      for (const m of line.matchAll(PROP_RE)) {
        if (inToken(m.index)) continue;
        const value = normalize(m[2]);
        if (
          value.includes("var(") ||
          /^(inherit|initial|unset|none|auto|0)$/.test(value)
        )
          continue;
        if (
          PROP_TO_CATEGORY.get(m[1]) === "maxWidth" &&
          /^(100%|fit-content|max-content|min-content)$/.test(value)
        )
          continue;
        addTo(literals, PROP_TO_CATEGORY.get(m[1]), value, loc);
      }

      for (const m of line.matchAll(BREAKPOINT_RE))
        addTo(literals, "breakpoint", `${toPx(m[1], m[2])}px`, loc);
      for (const m of line.matchAll(NEUTRAL_RE)) bump(neutrals, m[1], loc);
      for (const m of line.matchAll(IMPORT_RE)) {
        const fam = iconFamily(m[1]);
        if (fam) bump(icons, fam, loc);
      }

      if (!NOT_COLOR_CONTEXT.test(line)) {
        const compared = [...line.matchAll(COMPARED_HEX_RE)].map((c) => [
          c.index,
          c.index + c[0].length,
        ]);
        for (const m of line.matchAll(HEX_RE))
          if (
            !inToken(m.index) &&
            !compared.some(([s, e]) => m.index >= s && m.index < e)
          )
            addTo(literals, "color", normalize(m[0]), loc);
      }
      for (const m of line.matchAll(COLOR_FN_RE))
        if (!inToken(m.index)) addTo(literals, "color", normalize(m[0]), loc);

      if (MOTION_LINE.test(line) && !tokenSpans.length) {
        for (const m of line.matchAll(DURATION_RE))
          addTo(literals, "duration", `${m[1]}${m[2]}`, loc);
        for (const m of line.matchAll(EASING_RE))
          addTo(literals, "easing", normalize(m[0]), loc);
      }
    });
  }
  // One level of `--a: var(--b)`: a token that points at another takes its value (same scope first), so exact swaps and parity see it.
  for (const a of aliases) {
    const target =
      tokens.find((t) => t.name === a.alias && t.scope === a.scope) ??
      tokens.find((t) => t.name === a.alias);
    if (target)
      tokens.push({
        name: a.name,
        value: target.value,
        loc: a.loc,
        scope: a.scope,
        alias_of: a.alias,
        ...(target.format && { format: target.format }),
      });
  }
  const invalidThemeColors = tokens
    .filter(isBrokenThemeColor)
    .map((t) => ({ name: t.name, alias_of: t.alias_of ?? null, loc: t.loc }));
  return {
    literals,
    tokens: tokens.filter((t) => !isBrokenThemeColor(t)),
    neutrals,
    icons,
    invalidThemeColors,
  };
}

// Tailwind v4 reads `@theme` --color-* as a finished color: bare channels there (direct or through var()) paint nothing.
const isBrokenThemeColor = (t) =>
  t.format === "channels" &&
  t.name.startsWith("--color-") &&
  /@theme/.test(t.scope ?? "");

function byCategory(entries) {
  const out = {};
  for (const e of entries) {
    (out[e.category] ??= []).push({
      value: e.value,
      count: e.count,
      locations: e.locations,
    });
  }
  for (const list of Object.values(out))
    list.sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  return Object.fromEntries(
    Object.entries(out).sort(([a], [b]) => a.localeCompare(b)),
  );
}

/** Literals whose value equals a token's value exactly: the only safe auto-fix swaps. */
function exactTokenMatches(literals, tokens) {
  const byValue = new Map();
  for (const t of tokens) {
    if (!byValue.has(t.value)) byValue.set(t.value, new Map());
    byValue.get(t.value).set(t.name, t.format);
  }
  // What the literal becomes: a channels token keeps its color function (`hsl(var(--x))`); `$x` / `@x` only inside a preprocessor file that already imports its definition.
  const swapAs = (name, format, value) =>
    /^[$@]/.test(name)
      ? name
      : format === "channels"
        ? `${value.slice(0, value.indexOf("("))}(var(${name}))`
        : `var(${name})`;
  const matches = [];
  for (const e of literals.values()) {
    const names = byValue.get(e.value);
    if (!names) continue;
    const sorted = [...names.keys()].sort();
    matches.push({
      category: e.category,
      value: e.value,
      tokens: sorted,
      swap_as: sorted.map((n) => swapAs(n, names.get(n), e.value)),
      count: e.count,
      locations: e.locations,
    });
  }
  return matches.sort((a, b) => b.count - a.count);
}

function dedupeTokens(tokens) {
  const seen = new Map();
  for (const t of tokens) {
    const key = `${t.name}@${t.scope ?? ""}=${t.value}`;
    if (!seen.has(key)) seen.set(key, t);
  }
  return [...seen.values()].sort(
    (a, b) =>
      a.name.localeCompare(b.name) ||
      (a.scope ?? "").localeCompare(b.scope ?? ""),
  );
}

function listFiles(root) {
  return walkFiles(root).filter(isUiFile).sort();
}

function readSystem(root) {
  const file = path.join(root, STATE_DIR, "system.json");
  if (!existsSync(file)) return { file, data: null };
  try {
    return { file, data: JSON.parse(readFileSync(file, "utf8")) };
  } catch {
    return { file, data: null, corrupt: true };
  }
}

function writeSystem(file, data) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf8");
}

function tailwindConfigs(root) {
  return walkFiles(root)
    .filter((f) => /(^|\/)tailwind\.config\.[cm]?[jt]s$/.test(f))
    .sort();
}

const isColorValue = (v) =>
  /^#[0-9a-f]{3,8}$/i.test(v) ||
  /^(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\(/i.test(v);

/** Light/dark parity of color tokens and foreground-pair contrast read from the stylesheets. Report-only. */
function themeChecks(tokens) {
  const light = new Map();
  const dark = new Map();
  for (const t of tokens) {
    if (!t.scope || !isColorValue(t.value)) continue;
    if (DARK_RE.test(t.scope)) dark.set(t.name, t.value);
    else if (LIGHT_RE.test(t.scope)) light.set(t.name, t.value);
  }
  const out = {
    has_dark: dark.size > 0,
    light_count: light.size,
    dark_count: dark.size,
    missing_in_dark: [],
    pair_failures: [],
    unparsed_pairs: 0,
  };
  if (dark.size)
    out.missing_in_dark = [...light.keys()]
      .filter((n) => !dark.has(n))
      .sort()
      .slice(0, 30);
  for (const [theme, map] of [
    ["light", light],
    ["dark", dark],
  ]) {
    for (const [fg, fgValue] of map) {
      const bgName =
        fg === "--foreground"
          ? "--background"
          : fg.endsWith("-foreground")
            ? fg.slice(0, -"-foreground".length)
            : null;
      if (!bgName || !map.has(bgName)) continue;
      const a = parseColor(fgValue);
      const b = parseColor(map.get(bgName));
      if (!a || !b || b[3] < 1) {
        out.unparsed_pairs++;
        continue;
      }
      const fgOver =
        a[3] < 1 ? [0, 1, 2].map((i) => a[3] * a[i] + (1 - a[3]) * b[i]) : a;
      const ratio = Math.round(contrast(fgOver, b) * 100) / 100;
      if (ratio < 4.5)
        out.pair_failures.push({
          theme,
          foreground: fg,
          background: bgName,
          ratio,
        });
    }
  }
  return out;
}

/** DESIGN.md YAML frontmatter (typography / rounded / spacing) as the declared scale. Minimal indent-based reader, no dependency. */
function readDesignScale(root) {
  // The root DESIGN.md wins; a generated .stitch/DESIGN.md (read-only) is the fallback.
  let fm = null;
  let source;
  for (source of ["DESIGN.md", ".stitch/DESIGN.md"]) {
    try {
      const text = readFileSync(path.join(root, source), "utf8");
      fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    } catch {
      // missing file: try the next one
    }
    if (fm) break;
  }
  if (!fm) return null;
  const doc = {};
  const stack = [{ indent: -1, obj: doc }];
  for (const raw of fm[1].split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith("#")) continue;
    const m = raw.match(/^(\s*)([\w-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const indent = m[1].length;
    while (stack.length > 1 && stack[stack.length - 1].indent >= indent)
      stack.pop();
    const parent = stack[stack.length - 1].obj;
    const val = m[3].trim().replace(/^["']|["']$/g, "");
    if (val === "") {
      parent[m[2]] = {};
      stack.push({ indent, obj: parent[m[2]] });
    } else parent[m[2]] = val;
  }
  const collect = (obj, keys) => {
    const out = new Set();
    const walk = (o) => {
      for (const [k, v] of Object.entries(o ?? {})) {
        if (typeof v === "object") walk(v);
        else if (keys.includes(k)) out.add(v);
      }
    };
    walk(obj);
    return [...out];
  };
  const scale = {
    radius: Object.values(doc.rounded ?? {}).filter(
      (v) => typeof v === "string",
    ),
    fontSize: collect(doc.typography, ["fontSize"]),
    lineHeight: collect(doc.typography, ["lineHeight"]),
    letterSpacing: collect(doc.typography, ["letterSpacing"]),
    spacing: Object.values(doc.spacing ?? {}).filter(
      (v) => typeof v === "string",
    ),
    spacing_unit:
      typeof doc.spacing?.unit === "string" ? doc.spacing.unit : null,
  };
  return Object.values(scale).some((v) => (Array.isArray(v) ? v.length : v))
    ? { source, ...scale }
    : null;
}

const dimPx = (v) => {
  const m = String(v)
    .trim()
    .match(/^(-?[\d.]+)(px|rem|em)$/);
  return m ? toPx(m[1], m[2]) : null;
};

/** Literals outside the declared DESIGN.md scale. Suggestions only: DESIGN.md frontmatter is never edited. */
function offScale(literals, scale) {
  if (!scale) return [];
  const out = [];
  const unit = scale.spacing_unit ? dimPx(scale.spacing_unit) : null;
  for (const e of literals.values()) {
    const declared = scale[e.category === "spacing" ? "spacing" : e.category];
    if (!Array.isArray(declared) || !declared.length) continue;
    const okPx = new Set(declared.map(dimPx).filter((n) => n !== null));
    const okRaw = new Set(declared.map((d) => String(d).trim()));
    const parts = e.value.split(/\s+/);
    const bad = parts.some((p) => {
      if (okRaw.has(p)) return false;
      const px = dimPx(p);
      if (px === null) return false; // unitless, percent, keyword: not a scale question
      if (px === 0 || okPx.has(px)) return false;
      if (e.category === "spacing" && unit && px % unit === 0) return false;
      return true;
    });
    if (bad)
      out.push({
        category: e.category,
        value: e.value,
        count: e.count,
        locations: e.locations,
      });
  }
  return out.sort((a, b) => b.count - a.count);
}

function buildInventory(root, isGit) {
  const files = listFiles(root);
  const { literals, tokens, neutrals, icons, invalidThemeColors } = scan(
    root,
    files,
  );
  const uniqueTokens = dedupeTokens(tokens);
  const designScale = readDesignScale(root);
  const declared = declaredIconFamilies(root);
  const imported = summarize(icons);
  const iconSet = new Set([...declared, ...imported.map((e) => e.family)]);
  return {
    generated_at: nowParts().iso,
    head: isGit ? head(root) : null,
    file_count: files.length,
    token_count: uniqueTokens.length,
    tailwind_configs: tailwindConfigs(root),
    tokens: uniqueTokens,
    values: byCategory(literals.values()),
    exact_token_matches: exactTokenMatches(literals, uniqueTokens),
    theme: themeChecks(uniqueTokens),
    invalid_theme_colors: invalidThemeColors,
    design_scale: designScale,
    off_scale: offScale(literals, designScale),
    tailwind_neutrals: {
      families: summarize(neutrals),
      mixed: neutrals.size > 1,
    },
    icon_libs: { declared, imported, mixed: iconSet.size > 1 },
  };
}

function parseAtmosphere(arg) {
  const out = {};
  for (const part of arg.split(",")) {
    const [k, v] = part.split("=").map((s) => s.trim());
    if (!["density", "variance", "motion"].includes(k))
      throw new Error(`unknown axis: ${k}`);
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1 || n > 10)
      throw new Error(`${k} must be an integer 1-10`);
    out[k] = n;
  }
  for (const k of ["density", "variance", "motion"])
    if (!(k in out)) throw new Error(`missing axis: ${k}`);
  return out;
}

function main() {
  const { root, isGit } = projectRoot();
  const sys = readSystem(root);

  const atmosphereArg = flagValue("--atmosphere");
  if (atmosphereArg !== undefined) {
    const source = flagValue("--source") ?? "inferred";
    if (!["inferred", "user"].includes(source))
      throw new Error("--source must be inferred or user");
    const atmosphere = {
      ...parseAtmosphere(atmosphereArg),
      source,
      basis: flagValue("--basis") ?? "",
      set_at: nowParts().iso,
    };
    // An inferred motion score is a conservative cap, never above 4.
    if (source === "inferred" && atmosphere.motion > 4) atmosphere.motion = 4;
    const next = { schema_version: 1, ...(sys.data ?? {}), atmosphere };
    writeSystem(sys.file, next);
    printJson({ wrote: toPosix(path.relative(root, sys.file)), atmosphere });
    return;
  }

  if (hasFlag("--compare")) {
    if (!sys.data?.inventory) {
      printJson({
        has_inventory: false,
        note: "no stored inventory; run with --write on a full or first run",
      });
      return;
    }
    const scope = computeScope({});
    const { literals, tokens, neutrals, icons, invalidThemeColors } = scan(
      root,
      scope.files,
    );
    const stored = sys.data.inventory;
    const seen = new Set(
      Object.entries(stored.values ?? {}).flatMap(([cat, list]) =>
        list.map((e) => `${cat}\u0000${e.value}`),
      ),
    );
    const fresh = [...literals.values()].filter(
      (e) => !seen.has(`${e.category}\u0000${e.value}`),
    );
    // Tokens are matched against the stored token list plus tokens defined in these files.
    const allTokens = dedupeTokens([
      ...(stored.tokens ?? []).filter((t) => !isBrokenThemeColor(t)),
      ...tokens,
    ]);
    printJson({
      has_inventory: true,
      scanned_files: scope.file_count,
      new_values: byCategory(fresh),
      exact_token_matches: exactTokenMatches(literals, allTokens),
      invalid_theme_colors: invalidThemeColors,
      off_scale: offScale(
        literals,
        stored.design_scale ?? readDesignScale(root),
      ),
      // Families the stored inventory has not seen (older inventories lack these keys: everything is then new).
      new_neutral_families: summarize(neutrals).filter(
        (e) =>
          !(stored.tailwind_neutrals?.families ?? []).some(
            (o) => o.family === e.family,
          ),
      ),
      new_icon_families: summarize(icons).filter(
        (e) =>
          !(stored.icon_libs?.declared ?? []).includes(e.family) &&
          !(stored.icon_libs?.imported ?? []).some(
            (o) => o.family === e.family,
          ),
      ),
    });
    return;
  }

  const inventory = buildInventory(root, isGit);
  if (hasFlag("--write")) {
    const next = { schema_version: 1, ...(sys.data ?? {}), inventory };
    writeSystem(sys.file, next);
    printJson({
      wrote: toPosix(path.relative(root, sys.file)),
      file_count: inventory.file_count,
      token_count: inventory.token_count,
      categories: Object.fromEntries(
        Object.entries(inventory.values).map(([k, v]) => [k, v.length]),
      ),
      exact_token_matches: inventory.exact_token_matches,
      invalid_theme_colors: inventory.invalid_theme_colors,
      theme: {
        has_dark: inventory.theme.has_dark,
        missing_in_dark: inventory.theme.missing_in_dark,
        pair_failures: inventory.theme.pair_failures,
      },
      off_scale: inventory.off_scale,
      neutral_families: inventory.tailwind_neutrals.families.map(
        (e) => e.family,
      ),
      icon_families: [
        ...new Set([
          ...inventory.icon_libs.declared,
          ...inventory.icon_libs.imported.map((e) => e.family),
        ]),
      ].sort(),
      kept_keys: Object.keys(sys.data ?? {}).filter((k) => k !== "inventory"),
    });
    return;
  }
  printJson(inventory);
}

try {
  main();
} catch (err) {
  process.stderr.write(`inventory: ${err.message}\n`);
  process.exit(1);
}
