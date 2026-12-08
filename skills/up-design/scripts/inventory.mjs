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
import { STATE_DIR, flagValue, hasFlag, head, nowParts, printJson, projectRoot, toPosix } from "./_common.mjs";
import { computeScope, isUiFile, walkFiles } from "./scope.mjs";

const MAX_LOCATIONS = 3;

// Category -> property names (CSS and camelCase JS). Value goes through normalize().
const PROPS = {
  fontSize: ["font-size", "fontSize"],
  fontFamily: ["font-family", "fontFamily"],
  fontWeight: ["font-weight", "fontWeight"],
  spacing: [
    "padding", "padding-top", "padding-right", "padding-bottom", "padding-left", "padding-inline", "padding-block",
    "margin", "margin-top", "margin-right", "margin-bottom", "margin-left", "margin-inline", "margin-block",
    "gap", "row-gap", "column-gap",
    "padding", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft",
    "margin", "marginTop", "marginRight", "marginBottom", "marginLeft", "rowGap", "columnGap",
  ],
  radius: ["border-radius", "borderRadius"],
  shadow: ["box-shadow", "boxShadow"],
  zIndex: ["z-index", "zIndex"],
};
const PROP_TO_CATEGORY = new Map(Object.entries(PROPS).flatMap(([cat, names]) => names.map((n) => [n, cat])));
const PROP_RE = new RegExp(`(?<![\\w-])(${[...PROP_TO_CATEGORY.keys()].sort((a, b) => b.length - a.length).join("|")})\\s*:\\s*((?:(?!,\\s*[A-Za-z-]+\\s*:)[^;{}\\n])+)`, "g");
const TOKEN_RE = /(?<![\w-])(--[\w-]+)\s*:\s*([^;{}\n]+)/g;
const HEX_RE = /(?<![\w&])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g;
const COLOR_FN_RE = /\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\([^)]*\)/gi;
const NOT_COLOR_CONTEXT = /\b(?:href|to|id|src|htmlFor|for)\s*=\s*["'{]*\s*["']?#/;
const MOTION_LINE = /\b(?:transition|animation|duration|easing|ease)\b/i;
const DURATION_RE = /(?<![\w.#-])(\d*\.?\d+)(ms|s)\b/g;
const EASING_RE = /cubic-bezier\([^)]*\)|\bease-in-out\b|\bease-in\b|\bease-out\b|\blinear\(|\blinear\b|\bease\b|\bspring\b/g;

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

function isComment(line) {
  const t = line.trim();
  return t.startsWith("//") || t.startsWith("*") || t.startsWith("/*") || t.startsWith("<!--");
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
const NEUTRAL_RE = /(?<![\w-])(?:bg|text|border|ring|divide|fill|stroke|outline|placeholder|from|to|via)-(gray|slate|zinc|neutral|stone)-\d{2,3}(?![\w-])/g;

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
const iconFamily = (pkg) => ICON_FAMILIES.find(([, re]) => re.test(pkg))?.[0] ?? null;

function declaredIconFamilies(root) {
  try {
    const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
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

/** Scan files; returns { literals: Map, tokens: [{name,value,loc}], neutrals: Map, icons: Map }. Values using var() are tokens in use, not literals. */
function scan(root, files) {
  const literals = new Map();
  const tokens = [];
  const neutrals = new Map();
  const icons = new Map();
  const bump = (map, key, loc) => {
    const e = map.get(key) ?? map.set(key, { count: 0, locations: [] }).get(key);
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
    lines.forEach((line, i) => {
      if (isComment(line) || line.length > 2000) return;
      const loc = `${rel}:${i + 1}`;
      const tokenSpans = [];

      for (const m of line.matchAll(TOKEN_RE)) {
        const value = normalize(m[2]);
        if (value && !value.includes("var(")) tokens.push({ name: m[1], value, loc });
        tokenSpans.push([m.index, m.index + m[0].length]);
      }
      const inToken = (idx) => tokenSpans.some(([a, b]) => idx >= a && idx < b);

      for (const m of line.matchAll(PROP_RE)) {
        if (inToken(m.index)) continue;
        const value = normalize(m[2]);
        if (value.includes("var(") || /^(inherit|initial|unset|none|auto|0)$/.test(value)) continue;
        addTo(literals, PROP_TO_CATEGORY.get(m[1]), value, loc);
      }

      for (const m of line.matchAll(NEUTRAL_RE)) bump(neutrals, m[1], loc);
      for (const m of line.matchAll(IMPORT_RE)) {
        const fam = iconFamily(m[1]);
        if (fam) bump(icons, fam, loc);
      }

      if (!NOT_COLOR_CONTEXT.test(line)) {
        for (const m of line.matchAll(HEX_RE)) if (!inToken(m.index)) addTo(literals, "color", normalize(m[0]), loc);
      }
      for (const m of line.matchAll(COLOR_FN_RE)) if (!inToken(m.index)) addTo(literals, "color", normalize(m[0]), loc);

      if (MOTION_LINE.test(line) && !tokenSpans.length) {
        for (const m of line.matchAll(DURATION_RE)) addTo(literals, "duration", `${m[1]}${m[2]}`, loc);
        for (const m of line.matchAll(EASING_RE)) addTo(literals, "easing", normalize(m[0]), loc);
      }
    });
  }
  return { literals, tokens, neutrals, icons };
}

function byCategory(entries) {
  const out = {};
  for (const e of entries) {
    (out[e.category] ??= []).push({ value: e.value, count: e.count, locations: e.locations });
  }
  for (const list of Object.values(out)) list.sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

/** Literals whose value equals a token's value exactly: the only safe auto-fix swaps. */
function exactTokenMatches(literals, tokens) {
  const byValue = new Map();
  for (const t of tokens) {
    if (!byValue.has(t.value)) byValue.set(t.value, new Set());
    byValue.get(t.value).add(t.name);
  }
  const matches = [];
  for (const e of literals.values()) {
    const names = byValue.get(e.value);
    if (names) matches.push({ category: e.category, value: e.value, tokens: [...names].sort(), count: e.count, locations: e.locations });
  }
  return matches.sort((a, b) => b.count - a.count);
}

function dedupeTokens(tokens) {
  const seen = new Map();
  for (const t of tokens) if (!seen.has(`${t.name}=${t.value}`)) seen.set(`${t.name}=${t.value}`, t);
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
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
  return walkFiles(root).filter((f) => /(^|\/)tailwind\.config\.[cm]?[jt]s$/.test(f)).sort();
}

function buildInventory(root, isGit) {
  const files = listFiles(root);
  const { literals, tokens, neutrals, icons } = scan(root, files);
  const uniqueTokens = dedupeTokens(tokens);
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
    tailwind_neutrals: { families: summarize(neutrals), mixed: neutrals.size > 1 },
    icon_libs: { declared, imported, mixed: iconSet.size > 1 },
  };
}

function parseAtmosphere(arg) {
  const out = {};
  for (const part of arg.split(",")) {
    const [k, v] = part.split("=").map((s) => s.trim());
    if (!["density", "variance", "motion"].includes(k)) throw new Error(`unknown axis: ${k}`);
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1 || n > 10) throw new Error(`${k} must be an integer 1-10`);
    out[k] = n;
  }
  for (const k of ["density", "variance", "motion"]) if (!(k in out)) throw new Error(`missing axis: ${k}`);
  return out;
}

function main() {
  const { root, isGit } = projectRoot();
  const sys = readSystem(root);

  const atmosphereArg = flagValue("--atmosphere");
  if (atmosphereArg !== undefined) {
    const source = flagValue("--source") ?? "inferred";
    if (!["inferred", "user"].includes(source)) throw new Error("--source must be inferred or user");
    const atmosphere = { ...parseAtmosphere(atmosphereArg), source, basis: flagValue("--basis") ?? "", set_at: nowParts().iso };
    // An inferred motion score is a conservative cap, never above 4.
    if (source === "inferred" && atmosphere.motion > 4) atmosphere.motion = 4;
    const next = { schema_version: 1, ...(sys.data ?? {}), atmosphere };
    writeSystem(sys.file, next);
    printJson({ wrote: toPosix(path.relative(root, sys.file)), atmosphere });
    return;
  }

  if (hasFlag("--compare")) {
    if (!sys.data?.inventory) {
      printJson({ has_inventory: false, note: "no stored inventory; run with --write on a full or first run" });
      return;
    }
    const scope = computeScope({});
    const { literals, tokens, neutrals, icons } = scan(root, scope.files);
    const stored = sys.data.inventory;
    const seen = new Set(Object.entries(stored.values ?? {}).flatMap(([cat, list]) => list.map((e) => `${cat}\u0000${e.value}`)));
    const fresh = [...literals.values()].filter((e) => !seen.has(`${e.category}\u0000${e.value}`));
    // Tokens are matched against the stored token list plus tokens defined in these files.
    const allTokens = dedupeTokens([...(stored.tokens ?? []), ...tokens]);
    printJson({
      has_inventory: true,
      scanned_files: scope.file_count,
      new_values: byCategory(fresh),
      exact_token_matches: exactTokenMatches(literals, allTokens),
      // Families the stored inventory has not seen (older inventories lack these keys: everything is then new).
      new_neutral_families: summarize(neutrals).filter((e) => !(stored.tailwind_neutrals?.families ?? []).some((o) => o.family === e.family)),
      new_icon_families: summarize(icons).filter(
        (e) => !(stored.icon_libs?.declared ?? []).includes(e.family) && !(stored.icon_libs?.imported ?? []).some((o) => o.family === e.family),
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
      categories: Object.fromEntries(Object.entries(inventory.values).map(([k, v]) => [k, v.length])),
      exact_token_matches: inventory.exact_token_matches,
      neutral_families: inventory.tailwind_neutrals.families.map((e) => e.family),
      icon_families: [...new Set([...inventory.icon_libs.declared, ...inventory.icon_libs.imported.map((e) => e.family)])].sort(),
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
