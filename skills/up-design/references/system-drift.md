# System inventory, drift and atmosphere

Two project-level inputs: the visual system the project **actually uses** (inventory → drift), and how dense, varied and animated it is **meant** to be (atmosphere). Diagnosis only; fixes follow the boundaries below.

## Contents

1. Inventory
2. Drift check (step 2.3)
3. What auto-fixes and what does not
4. Atmosphere
5. Neither is a rule

## 1. Inventory

State file: `up-design/system.json` (JSON on purpose: `up-rules` compresses `.md` files under `up-design/`, and a machine-compared file must survive that). Script: `scripts/inventory.mjs`.

| When                                 | Command                                            | Effect                                                                                                         |
| ------------------------------------ | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| full mode, or `has_inventory` false  | `node <skill-dir>/scripts/inventory.mjs --write`   | Full-project scan; replaces `inventory`, keeps `atmosphere`                                                    |
| quick mode with `has_inventory` true | `node <skill-dir>/scripts/inventory.mjs --compare` | Scans in-scope files; prints values the stored inventory has not seen, and exact token matches; writes nothing |

Quick mode never rebuilds an existing inventory: a partial scan would overwrite the full picture. Build it even when the project has tokens; token projects drift too (a hard-coded value beside a token holding the same value).

What it records:

- Token definitions (CSS custom properties, incl. Tailwind v4 `@theme`; SCSS `$x` and Less `@x` variables in `.scss` / `.sass` / `.less` files; `tailwind.config.*` files are listed but their JS values are not parsed), each with the rule `scope` it sits in (`:root`, `.dark`, `@theme`, a media query).
- shadcn v3 bare channels (`--primary: 221.2 83.2% 53.3%`) are stored as `hsl(221.2 83.2% 53.3%)` to equal the literal in code; a token that is only `var(--other)` takes that token's value (one level, `alias_of` names it). Exception: a `@theme` `--color-*` that resolves to bare channels is invalid in Tailwind v4; it is left out of tokens and listed in `invalid_theme_colors`.
- Literal values per category: color, fontSize, fontFamily, fontWeight, lineHeight, letterSpacing, spacing, radius, maxWidth, shadow, zIndex, duration, easing, breakpoint (`@media` widths, `em`/`rem` converted at 16px). Each value has a count and up to 3 `file:line`. Values using `var(...)` are token uses, not literals, and are not counted.
- Tailwind utility classes (`rounded-lg`, `p-4`) are already a scale and are not scanned, apart from two separate counts (`tailwind_neutrals`: which of gray / slate / zinc / neutral / stone the color utilities use; `icon_libs`: icon packages declared in `package.json` and imported in files); arbitrary values in `className` (`rounded-[7px]`, `bg-[#2563eb]`) are not scanned either, so grep for them (`-\[[\d#]`) in the same step.
- A hex string being compared (`x === "#fff"`, `case "#fff":`) is a value under test, not a style: it is not counted and never swapped.

The regex scan can be wrong either way (a `#abc` in a string, a value in a template literal). Counts are evidence, not verdicts; open the `file:line` before reporting a gap.

## 2. Drift check (step 2.3)

Compare in-scope usage against the project's own system, not against a generic standard. Report per category, one row per finding, with count and `file:line`:

- **Variety**: too many distinct values for one job. Rough flags, not laws: more than 3 radii, more than 3 distinct shadows, more than 6 font sizes across the project (per-screen count: `criteria.md` Typography), z-index values with no scale (1, 2, 5, 9, 10, 99, 999, 9999), more than 3 distinct durations or 2 easings per job (enter/exit, move, hover, constant); the `motion-build.md` A5 set counts as one scale; photos on one page that mix square and rounded corners, or use two non-zero radii (circles and full-bleed images aside). A scale the project clearly chose (documented tokens, a DESIGN.md section) is not variety.
- **Outlier**: one value far from its neighbors (`7px` among 4, 8, 12, 16; `13px` among 12, 14, 16). The outlier's nearest scale step is the suggestion.
- **Off-token**: a literal equal to, or nearly equal to, a defined token. Equal is an auto-fix (section 3); nearly equal is a suggestion.
- **Breakpoints and widths**: more than 4 distinct `breakpoint` values, or near-duplicates (767 / 768 / 800), and `maxWidth` containers that differ without a clear reason (a prose measure and a page container are different jobs). Report-only: one breakpoint set is a layout decision.
- **Off-scale**: when `DESIGN.md` has YAML frontmatter (root file; without one, `.stitch/DESIGN.md`, read-only; `design_scale.source` names it), `design_scale` holds its `rounded`, `typography` (fontSize, lineHeight, letterSpacing) and `spacing` values, and `off_scale` lists literals outside them (spacing also accepts multiples of `spacing.unit`; unitless, percent and keyword values are skipped). Suggestion naming the nearest declared step; never an edit to the frontmatter.
- **Theme parity**: `theme.missing_in_dark` lists color tokens defined for light (`:root`, `@theme`) with no dark counterpart: dark silently keeps the light value. `theme.pair_failures` lists `--X` / `--X-foreground` (and `--background` / `--foreground`) pairs under 4.5:1 per theme, read from hex (incl. 4/8-digit), `rgb()` and `hsl()`; a translucent foreground (`#00000066`, `rgb(0 0 0 / 40%)`) is composited over its background first, a translucent background has no known backdrop and counts as unparsed; `oklch` and other values count in `unparsed_pairs` and stay 「未驗證」. Both are suggestions, never token edits, project-wide: list once, not per file. Quick mode does not rebuild this; it reads the stored `theme`.
- **Unused token**: defined, zero uses. List only; do not delete.
- **Invalid theme color** (high): `invalid_theme_colors` entries make utilities like `bg-primary` paint nothing. Suggest wrapping the mapping in `hsl(…)` after confirming no consumer already writes `hsl(var(--x))` around the `--color-*`; report-only (changes pixels).
- **Mixed neutrals**: `tailwind_neutrals.mixed` is true (two or more of gray / slate / zinc / neutral / stone across `bg-` / `text-` / `border-` / `ring-` classes): warm and cool grays side by side. Report the counts and `file:line`, and suggest the family used most. A project whose tokens already map one family (a `--muted` built on it) is checking the wrong layer; say so instead.
- **Mixed icon sets**: `icon_libs.mixed` is true (more than one family: lucide, heroicons, react-icons, tabler, phosphor, fontawesome, material, remix…). Different stroke weights and corner styles on one screen read as unfinished. Report each family with its places and suggest the one most imported. Icon stroke that does not match the weight of the text beside it belongs here too. A family listed in `package.json` and never imported is an unused dependency: list it only.

Overlaps are listed once. `criteria.md` already owns hard-coded colors (Color) and the 4/8px scale (Whitespace): those findings stay under their criteria; this check adds only the evidence (counts, locations) and the categories criteria.md does not cover: radius, shadow, type-scale variety, z-index, duration and easing variety, mixed neutrals and mixed icon sets. Both of the last two change pixels, so they are report-only (section 3). Quick mode: `--compare` lists `new_neutral_families` / `new_icon_families` that the stored inventory has not seen; an inventory written before these keys existed reports every family as new, so read the counts, not the word "new".

## 3. What auto-fixes and what does not

**Auto-fix, in-scope files only: exact-value token swap.** The literal, after normalization (lowercase hex, collapsed spaces), is byte-equal to a token's value, so replacing it with the token changes no pixel.

- The script's `exact_token_matches` lists them, each with `swap_as`, the exact replacement: `var(--token)`; for a shadcn channels token `hsl(var(--token))` (the token holds bare channels, so `var(--token)` alone would be invalid); for an SCSS `$x` / Less `@x` token the bare name, and only inside a preprocessor file that is the definition or already imports it (`@use` / `@import`); a literal in a `.css`, `.tsx` or other file that cannot see the variable is a suggestion, not a swap (in a Tailwind class prefer an existing theme utility such as `bg-primary`; else v4 `bg-(--token)`, v3 `bg-[color:var(--token)]`, a channels token `bg-[hsl(var(--token))]`).
- Ambiguity (two tokens with the same value, e.g. `--primary` and `--link`) → pick the one whose name matches the property's role; no clear role → suggestion, not a swap.

**Report only (設計建議（未套用）): everything else.** Snapping `13px` to `12px`, merging `#2564eb` into `#2563eb`, collapsing five radii to three, introducing a z-index scale. These change pixels or layout and are the user's call. Each row needs the concrete value, the target and the places.

Never add a token to make a swap possible; a new token is a new design decision.

## 4. Atmosphere

Three dials, 1–10, stored under `atmosphere` in `up-design/system.json`:

| Dial     | Low (1–3)                      | Mid (4–7)               | High (8–10)                     |
| -------- | ------------------------------ | ----------------------- | ------------------------------- |
| density  | airy, generous whitespace      | balanced app            | dense, cockpit-like, data-first |
| variance | symmetric, predictable layouts | some deliberate offsets | asymmetric, experimental        |
| motion   | static, state changes only     | fluid but quiet         | choreographed, cinematic        |

**Source, in order.** A `DESIGN.md` generated by a design tool (`**Skill:** stitch-design-taste`, a dial table left at its defaults) holds tool defaults: not user-stated unless the user confirmed or edited them, and never a reason for endless loops or list-entrance stagger. **The dials never come from reading the project's current animation or spacing:** a project full of excess animation would score high on motion and then excuse exactly what step 2.9 removes.

1. **User-stated**: a value the user wrote in `DESIGN.md › Atmosphere` or attached to this trigger. Use as is. `source: "user"`.
2. **Product-type default**: judge the product type from the app itself (routes, copy, package name), not from its styling:

   | Product                 | density | variance | motion |
   | ----------------------- | ------- | -------- | ------ |
   | Admin, dashboard        | 7       | 2        | 3      |
   | Tool or utility app     | 6       | 2        | 3      |
   | Content, blog, docs     | 4       | 3        | 3      |
   | Marketing, landing page | 3       | 5        | 4      |
   | Consumer app, unclear   | 5       | 3        | 4      |

   Store with `node <skill-dir>/scripts/inventory.mjs --atmosphere density=7,variance=2,motion=3 --source inferred --basis "<product type and why>"`. The script caps an inferred motion at 4.

An inferred value may only make the run **more conservative**: it can raise the bar for adding motion or bold layout, never lower the bar for removal and never justify keeping something `motion-audit.md` §B would delete. If `atmosphere` already exists with `source: "user"`, keep it; an existing inferred one is recomputed each full run.

Use: `design-judgment.md` §1 and §6, `criteria.md` Whitespace and Visual hierarchy, `motion-audit.md` §B and §D, `rendered-checks.md` (density figure-size and hero checks). Record the three values and the source in the report header.

## 5. Neither is a rule

`system.json` is observation. The inventory and an inferred atmosphere describe the project as it is; they are not the user's preference, so they never go to `DESIGN.md` or lint (SKILL.md step 5.2, Boundaries). The one path in: the user states an atmosphere value (or a scale) → `rule-routing.md` writes it to `DESIGN.md › Atmosphere` with the usual Why and comment.
