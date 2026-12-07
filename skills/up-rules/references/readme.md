# README.md sync (step 8)

Check project-root `./README.md` every run: inventory sync, structure sync and scripts sync all run every time.

**Exists** → read, compare refined rule files and actual directory structure, decide whether update needed: rule-file sections added/removed (incl. step-5 new `rules/*.md`) should reflect in README; command / skill / path / setting mentioned in README no longer exists or renamed. README language ≠ `--lng` language also counts as needs update; translate whole file to target (code blocks, paths, commands, proper nouns not translated). README violating any "Style guide" rule below also counts as needs update (paragraph length, table-vs-list choice, table alignment, emoji, bare URLs, history wording, length and depth budget, framed-figure format). Inventory mismatch (below) also counts. Restyle and trim to essentials; never add or alter facts—trimming detail is not a fact change. No update needed → state 「README 已同步，未改動」; do not change for change's sake.

**Missing** → create, same judgment for content, structured per Style guide; project-specific sections: directory tree per "Structure sync" (runtime artifacts noted as gitignored), inventory sections from "Inventory sync", Scripts section when a source exists, key settings, maintenance conventions.

## Inventory sync

Run every time, whether README exists or not. Compare what actually exists with what README lists; add missing, delete gone, order rows as actual, and **update** rows whose Purpose no longer matches the source.

- **Update** = existing row whose Purpose disagrees in meaning with its source (capability added/removed, renamed, trigger mode changed); rewrite the row, report `舊→新`. Wording-only differences are not updates; do not rewrite for change's sake.
- Purpose sources: `description` of SKILL.md / rule / subagent; leading comment of a hook script; plugin = `description` in `<installPath>/.claude-plugin/plugin.json` (`installPath` from `~/.claude/plugins/installed_plugins.json`). Source not found (e.g. `@builtin` plugin) → keep existing row, never mark updated.

| Category  | Actual source                                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Rules     | `./.claude/rules/**/*.md` (this repo: `./rules/**/*.md`)                                                                        |
| Skills    | `./.claude/skills/*/SKILL.md` (incl. symlinks into `.agents/skills/`; name = directory name) (this repo: `./skills/*/SKILL.md`) |
| Commands  | `./.claude/commands/**/*.md` (this repo: `./commands/**/*.md`)                                                                  |
| Subagents | `./.claude/agents/**/*.md` (this repo: `./agents/**/*.md`); name = frontmatter `name`, else filename without `.md`              |
| Hooks     | `hooks` events in `./.claude/settings.json` and the script files they call (this repo: `./settings.json`)                       |
| MCP       | `mcpServers` in `./.mcp.json`                                                                                                   |
| Plugins   | `enabledPlugins` entries set `true` in `./.claude/settings.json` (this repo: `./settings.json`)                                 |
| Scripts   | See "Scripts sync"                                                                                                              |

- List only items that exist in this project. Items from global `~/.claude/` not listed (exception: project root is itself `~/.claude`, e.g. this repo); never write "now provided globally" or similar.
- Category has items but README lacks its section → add section. Category empty → no section.
- Output one table per category, per "Tables": columns `Name | Purpose` (Rules, Skills, Commands, Subagents, MCP, Plugins), `Script | Event | Purpose` (Hooks) or `Script | Purpose` (Scripts); same headers and column order across runs. Purpose one line (≤ ~80 display width), taken from SKILL.md / rule / subagent `description` or first paragraph; never guess.
- Report per category what was added, removed or updated (`舊→新`); all matched → 「清單已同步」.
- Plugins: also report the installed version of each enabled plugin (`version` in `installed_plugins.json`) in the report only; never write versions into README (a version bump would force a README edit).

## Structure sync

Run every time. Source = tracked top-level entries of the project (not a git repo → top-level directory listing minus `.git`, `node_modules`, build output). Skip tool-config dotfiles (`.gitignore`, `.gitattributes`, `.prettierrc*`, `.editorconfig`), lockfiles and backup files (`*.bak*`, `*~`).

- README has no `📁 Structure` → add one, framed `[ STRUCTURE ]` tree per "Framed figures".
- README has one → adjust the tree:
  - Entry that is neither tracked nor matched by `.gitignore` → delete. A gitignored entry that exists only on some machines (e.g. `settings.local.json`) stays, so the tree does not flip between devices.
  - Tracked top-level entry missing from the tree → add, comment ≤3 words taken from its content; re-pad the whole frame afterwards.
  - Deeper entries the README hand-wrote stay while they exist; never expand deeper levels automatically.
- Report added/removed entries, or 「結構已同步」.

## Scripts sync

Run every time. List only what exists; no source at all → no Scripts section.

| Source                                    | Listed as                                                                    |
| ----------------------------------------- | ---------------------------------------------------------------------------- |
| `package.json` `scripts`                  | `<pm> run <name>`; pm from lockfile (pnpm / yarn / bun, else npm)            |
| `Makefile` / `justfile`                   | `make <target>` / `just <recipe>`; skip `.PHONY` and names starting with `_` |
| `pyproject.toml` `[project.scripts]`      | command name                                                                 |
| `./scripts/**`, `./bin/**` files          | relative path                                                                |
| script file named by `statusLine.command` | relative path (this repo: `statusline-command.mjs`)                          |

- One row per file across Hooks and Scripts: a script already listed under Hooks is not repeated, and a statusLine script under `scripts/` or `bin/` counts once. A hook with an inline command and no script file → Script cell `settings.json (inline command)`. Skip `node_modules`, `evals/**` and gitignored files.
- Purpose from the script's leading comment or the command it runs; never guess.
- More than 15 rows → wrap the table in `<details>`.
- Compare with README like Inventory sync: add, delete, update; report per source.

## Style guide

README is exempt from all terse style rules in step 6 (incl. fragment sentences and emoji ban)—readers are humans: full sentences, natural tone, lively but concise. New or updated content always in `--lng` language (default English), incl. directory-tree comments and table description columns.

**Structure** (top to bottom, skip what does not apply):

1. `# <emoji> <name>` + one-line tagline (≤120 chars). Badges only when they carry real signal (CI, version, license); config repos usually none
2. Intro: ≤2 sentences, or 3–6 highlights (table or bullets per "Writing")
3. Table of contents only when README exceeds 100 lines
4. `🚀 Quick start`: copy-pasteable code block
5. Project-specific sections (structure, commands, skills, subagents, settings, maintenance…)
6. Contributing / License only when repo has them

**Writing**:

- Paragraph ≤3 sentences. 3+ parallel items never one comma-chained paragraph
- 3+ parallel items sharing a key (name, command, path, role…) → **table first**: key in first column, description in last. See "Tables"
- Use a list instead only when:
  - any item's description exceeds 2 lines (~120 display width; CJK/full-width chars count 2, ≈60 CJK chars)—first trim per "Depth"; still too long → whole group as list, never mix table and list in one group
  - items have no natural key (plain sentences; table would be one column)
  - items are ordered steps → numbered list
- List item: one concept per bullet, `- **Name** — description` or ``- `code` — description``
- Table cell ≤ one short sentence (≤ ~120 display width); move detail to bullets under the table or `<details>`
- Code blocks carry a language tag; link repo files with relative links
- URLs never bare: `[text](url)` preferred, `<url>` when URL itself is the text—GFM autolink runs until whitespace or `<`, so adjacent CJK chars, full-width punctuation (`。，）：`) or other text get swallowed into link, breaking click. Inside `[text](url)` URL has no spaces (encode `%20`). URLs inside code blocks / inline code untouched
- Lively, not salesy: tagline says what the user gets, not the tech stack; features as highlight table (`Name | one sentence`), bullets `- **Name** — one sentence` only when a row would be too long, optional fitting emoji; verbs concrete ("customers file tickets, PMs reply live", not "provides ticketing")

**Current state only**:

- README describes what is true now. No history: migration, removal, relocation, rename, "formerly / no longer / now provided by / moved to / 原本 / 不再 / 改由 / 已移除 / 新增了". Deleted things simply disappear.
- History belongs in git log or CHANGELOG, not README.

**Depth** (README is a guide, not a spec):

- Test: would a newcomer need this on day one? No → leave out.
- Per feature: one-line summary plus ≤3 user-visible highlights; more → `<details>` or delete.
- Leave out: cache durations, DB columns and SQL, algorithms and formulas, file-level implementation maps, edge cases, UI micro-interactions (animation, skeleton timing). They live in `rules/` or code; link with one line (`details: .claude/rules/xxx.md`) when needed.
- Length budget: ≤300 lines for a typical project README (incl. `<details>` content). Over budget → cut detail first, fold second.

**Emoji**: one semantically fitting emoji at start of H1 and each H2, no repeats within a README; allowed on highlight rows / bullets and ✅ / ❌ in status columns; none inside body prose, code, or paths. Default picks for consistency across runs:

```
🚀 Quick start   ✨ Features    📁 Structure    ⚡ Commands     🧩 Skills
🤖 Subagents     🔌 Plugins     ⚙️ Settings     🛠️ Maintenance  📝 Notes
🤝 Contributing  📄 License     📜 Scripts
```

`📜 Scripts` goes right after `📁 Structure`.

**Tables**:

- **Aligned source**: one space padding each side of cell; pad with spaces to column width so every row's `|` lines up vertically; width = display width (CJK/full-width chars and emoji count 2); separator row dashes fill column width. Result should match `prettier --write` when project uses prettier (run it to verify). Literal `|` inside cell → `\|`
- **Consistent structure**: same-kind tables (e.g. inventory categories) share header names and column order; headers short, in `--lng` language; one format per column (all code or all plain text, never mixed); left-aligned by default, numeric columns `---:`; ≤4 columns, more → split table or move detail to bullets under it
- **Lean cells**: one short sentence per cell; no line breaks, no `<br>`, no lists inside; descriptions in same column similar length; too long → trim text, never widen column

**Markdown features**:

- GitHub callouts (`> [!NOTE]` etc.): ≤1 per section, never nested
- Long reference (full lists, platform workarounds) → `<details><summary>…</summary>` with a blank line after `</summary>`, else inner Markdown does not render
- Directory tree → framed `[ STRUCTURE ]` figure per "Framed figures"; comment ≤3 words; longer detail → bullets under the frame
- Flows of 3+ steps → framed `[ STEPS ]` figure; checklist → framed `[ CHECK ]` figure
- No Mermaid or SVG; ASCII figures only as "Framed figures"
- Not translated under `--lng`: callout keywords, emoji, frame titles, paths in directory tree

**Framed figures** (plain-text figures that render in any GitHub README; no renderer needed):

- Fence: bare ` ``` ` with no language tag
- Shape, every line the same display width W (CJK/full-width chars and emoji count 2), 40 ≤ W ≤ 80:
  - top: `+` + dashes + `[ TITLE ]` centered with one space each side + dashes + `+`
  - one blank row `|` + spaces + `|`, content rows `| <content padded> |`, one blank row
  - bottom: `+` + dashes + `+`
- TITLE: 1–2 uppercase English words, always English. Allowed set only: `STRUCTURE` (tree: `├─` `└─` `│`, comment aligned on the same row), `STEPS` (`1.` `2.` …), `CHECK` (`[x]` / `[ ]`), `WARNING` (real hazards only; ordinary notes stay `> [!NOTE]` callouts). Never invent other frames
- No link, URL or clickable text inside a frame (move it to a bullet under the frame); ≤2 frames per section
- Not framed: inventory / scripts / hooks tables (stay GFM tables), Quick start (stays a plain `bash` code block so it copies cleanly)
- Example:

````text
```
+----------------- [ STRUCTURE ] -----------------+
|                                                 |
| .claude                                         |
| ├─ skills     # Custom skills                   |
| └─ settings   # Harness config                  |
|                                                 |
+-------------------------------------------------+
```
````

**Self-check before writing**: skim headings + first line of each section; reader must learn what it is, how to start, where things live within 30 seconds. Then mechanical checks: every table's `|` aligned (full-width = 2) with consistent same-kind headers; line count within budget; zero history-wording hits (grep the words in "Current state only"); zero `mermaid` hits; every frame has equal-width lines, an allowed TITLE and no URL inside; zero bare URLs outside code (every `http(s)://` preceded by `(` or `<`); inventory categories match actual files; tree top-level entries match "Structure sync"; Scripts table matches its sources.
