---
name: up-design
description: "Diagnose and polish the current front-end project in one pass: fix layout, mobile, performance and animation problems, write a report, and record the user's rules in lint, DESIGN.md or a project skill."
argument-hint: "[--full] [--m]"
disable-model-invocation: true
---

# up-design

One repeatable UI pass on the current project: diagnose → write report → fix directly → verify → distill rules. User triggers it manually at irregular times; every run builds on the previous run's state, so work incrementally and accumulate perf baseline and rules.

Order: **fix what is broken** (animation on an unstable layout is wasted) → **remove excess** (redundant animation disturbs audit and perf measurement) → **add motion that is needed** → **distill rules** last, so the next agent starts with the project's preferences.

## Files

`<skill-dir>` = directory of this SKILL.md. Everything the run needs ships in this skill; read each file at the step that names it.

| File                                      | Read at                                          | Purpose                                                                         |
| ----------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------- |
| `references/design-judgment.md`           | step 1.4                                         | Judgment baseline for the whole run                                             |
| `references/ux-rules.md`                  | step 1.7, 2.2                                    | 13-section UX checklist (diagnostic baseline) + Grep tells appendix             |
| `references/criteria.md`                  | step 1.7                                         | Static design criteria                                                          |
| `references/ai-ux.md`                     | step 2.7                                         | AI feature UX checklist (only when `uses_ai`)                                   |
| `references/system-drift.md`              | step 1.6, 2.3, 5                                 | System inventory, drift check, atmosphere dials                                 |
| `references/rendered-checks.md`           | Screen verification, step 2.2–2.3, 2.8, 3.1, 4.3 | Screen procedure, browser probe: consistency, leftovers, links, resource budget |
| `references/stress-mobile.md`             | step 2.5–2.7, 3.3, screen verification, 4.3      | Worst-case data, mobile (`--m`), Sonner, layout shift + measurement             |
| `references/motion-audit.md`              | step 2.8–2.11, 4.2                               | Performance, removal, audit of existing motion, missing motion                  |
| `references/motion-build.md`              | step 2.10, 3.3                                   | Implementing animation; A5 owns curve and duration values                       |
| `references/motion-review.md`             | step 4.1                                         | Reviewing this run's animation                                                  |
| `references/rule-routing.md`              | step 1.5, 5                                      | Turning the user's corrections into lint / DESIGN.md / project skill            |
| `references/modern-web-guidance.md`       | step 2.8 (full), 3                               | Current platform guides before fixes, legacy scan, report format                |
| `assets/*-template.md`                    | as named                                         | Report, perf baseline, DESIGN.md, project skill skeletons                       |
| `assets/probe.js`                         | Screen verification, 4.3                         | In-page measurement; run with `agent-browser eval --stdin`                      |
| `scripts/inventory.mjs`                   | step 1.6, 2.3                                    | Writes/compares `up-design/system.json` (inventory, atmosphere)                 |
| `scripts/start_run.mjs`, `finish_run.mjs` | step 1.1, 6.2                                    | Start a run (mode, scope, report); record `last-run.json`                       |

Scripts use only Node.js 18+ built-ins; run on Windows and Linux from any directory inside the project. `scripts/scope.mjs` previews scope without creating files (`start_run.mjs` already includes its logic).

## Arguments

Given: `$ARGUMENTS` (blank = none). Any order, space-separated, e.g. `/up-design m`, `/up-design --full --m`. Pass them to the scripts as given; the scripts accept these forms.

| Argument | Meaning                                                                                                                        | Alias  |
| -------- | ------------------------------------------------------------------------------------------------------------------------------ | ------ |
| `--full` | Force whole-project check, no incremental                                                                                      | `full` |
| `--m`    | Project has mobile needs: apply the mobile section of `stress-mobile.md`, consider touch and small screens in every other step | `m`    |

Natural-language equivalents count as arguments: 「全面檢查」 = `--full`, 「要顧手機版」 = `--m`. Without `--m`/`m`, assume no mobile need; do not guess: a wrong guess wastes work on a desktop project or silently misses mobile problems.

## Flow

### 1. Prepare

1. Run inside the project (script finds the git root; non-git → current directory), passing the user's arguments:

   ```bash
   node <skill-dir>/scripts/start_run.mjs [--full|full] [--m|m]
   ```

   It creates `./up-design/` (first run or directory missing), ensures the directory is not ignored by `.gitignore`, decides this run's mode and scope, and creates this run's report from the template. Output JSON: `project_root`, `is_git`, `head`, `mode`, `reason`, `mobile`, `uses_sonner`, `last_run`, `file_count`, `files`, `created_state_dir`, `gitignore` (`status`, `actions`, `warnings`), `waivers` (`count`, `invalid`, `over_limit`), `has_inventory`, `atmosphere` (null when unset), `report_path`, `uses_ai` (true when `package.json` or an in-scope file shows an AI SDK). Do all later work under `project_root`.

2. `gitignore.status` is `still_ignored` → fix `.gitignore` by hand per `warnings` and record it in the report. `skipped` → `project_root` is `~/.claude`, which ignores `up-design/` on purpose: leave `.gitignore` as is (exception to the version-control rule in Boundaries).
3. Tell the user in one sentence the mode, reason and file count, then start without waiting for confirmation: manual trigger already means consent.
4. Read `references/design-judgment.md` as the judgment baseline for the whole run.
5. Read existing project rules: lint config, `DESIGN.md`, `.claude/skills/design-*/`, `CLAUDE.md` / `AGENTS.md`, `.claude/rules/*.md`, design tokens (CSS variables, tailwind config). Follow them all run; on conflict with the references' defaults they win, being the user's explicit preference for this project.
   - `DESIGN.md` starting with YAML frontmatter (`colors:`, `typography:`, `rounded:`…): frontmatter values are the project's tokens and a drift reference, not user rules; the file keeps its layout. `.stitch/DESIGN.md` is a generated extraction: tokens only, read-only (both: `rule-routing.md` §3).
   - `DESIGN.md` entries commented `observed from` record what the code does, not user rules: drift references only.
   - `waivers.count` > 0: `up-design/waivers.json` lists findings the user already judged false or intentional.
6. Read `references/system-drift.md`, then build the project's own picture: full mode or `has_inventory` false → `node <skill-dir>/scripts/inventory.mjs --write`; quick mode with an inventory → it is compared at step 2.3. Settle the atmosphere dials per that reference (a value the user wrote in `DESIGN.md` from item 5 above, else the product-type default) and store them; write the three values and their source in the report header. This is observation, not a rule. Do not stop to ask.
7. Read `references/ux-rules.md` and `references/criteria.md`. They are diagnostic baselines, not project rules (see Boundaries). Priority: project rules (incl. an atmosphere the user wrote in `DESIGN.md`) > ux-rules > modern-web-guidance > criteria and the other references; list conflicts in the report.

**Screen verification** (step 2 baseline, step 4 final; same method so they compare): procedure in `references/rendered-checks.md` §0 (screenshots at four widths, probe, layout shift, overlays, walk). No dev server or screenshot capability → code only, mark affected items 「未驗證（無畫面）」; a "looks better" without screenshots is not a verified fix, and screen verification is not a precondition for passing.

**modern-web-guidance**: fixes writing HTML / CSS / client JS that uses a platform feature → first look up guides per `references/modern-web-guidance.md` (scope, skip cases, report section live there); carry key points into step 3 animation work.

`file_count` is 0 → skip steps 2–4, go to step 5 rules check, then wrap up.

### 2. Diagnose

Find problems only; edit no file. A `.ts` / `.js` file clearly unrelated to UI is skipped. Survey everything before acting so fix order is sensible and nothing is edited just before proving deletable. A finding that matches a waiver (same check and target, and the code or element has not changed) is not a gap: it gets one line in the report's 「已豁免」 and no fix. `waivers.over_limit` is true or `waivers.invalid` > 0 → say in the report that the list needs cleaning. References named below are diagnosis-only: they list findings and fixes, never apply them.

1. Screen baseline: capture per "Screen verification", the baseline for step 4. Then write each in-scope route's screen job into the report header (`design-judgment.md` §9).
2. **UX rules check**: check **in-scope files only** against the 13 sections of `references/ux-rules.md`.
   - One verdict per section:
     - `pass`: one line of evidence
     - `gap`: `file:line` or screenshot region, violated rule, fix with numbers, impact high/medium/low
     - `N/A`: no such situation, or out of scope
     - `未驗證`: needs a real device or live traffic (soft-keyboard occlusion, sticky hover, tap delay, CWV p75); never claim pass
   - Method: grep/read the code for each section's tells (the Grep tells appendix at the end of `ux-rules.md`, each tagged with its §), plus the screen-verification screenshots. Out-of-scope problems go in the report only.
   - Probe routing (handling per `rendered-checks.md` §4): `links` → §10, `copy` → §11, `small_tap_targets` → §5, `leftovers` → 「診斷」 (diagnosed, never edited).
   - Bucket: §7 (gestures) and §12 (motion) gaps → animation fixes; the rest → 「穩定性」, as is any attribute or reduced-motion fix that step 3.2 puts there, even from §12. Items overlapping the mobile section of `stress-mobile.md` are listed once.
   - **Structural fixes** (new route, Dialog/Drawer wrapper, new component, new dependency) are not applied; list in 「未解決」 with a suggested approach.

3. **Static design**:
   - Score per `references/criteria.md`: "auto-fix" items → 「穩定性」; "report-only" items (originality, visual hierarchy, color ratio, layout) → 「設計建議（未套用）」. A criterion conflicting with a project rule is not a gap; list it as a conflict.
   - **Drift check** per `references/system-drift.md` §2 (full mode, or inventory first written this run: the stored inventory; quick mode with an earlier inventory: `inventory.mjs --compare`). Exact token swaps (each match's `swap_as`, §3) are auto-fix → 「穩定性」; everything else drift finds → 「設計建議（未套用）」.
   - Probe `consistency` findings (button and link looks, heading scale and alignment, misalignment, nested boxes, contrast, stretched images, overlapping text) join here, listed once with drift.
   - A `DESIGN.md` with YAML frontmatter: check each `X` / `on-X` color pair (`primary` / `on-primary`, `surface` / `on-surface`, `error` / `on-error`) for ≥ 4.5:1; a failing pair is a suggestion naming the pair and ratio, never an edit to the frontmatter.
4. **shadcn audit** (conditional): run only if the project root has `components.json` and `package.json` dependencies include `react`; otherwise note 「非 shadcn 專案，略過」. Run `npx -y @shadscan/cli --json` in the project root (do not `cd`), save output to the scratchpad, parse JSON regardless of exit code; command failure (offline, unsupported structure) → record reason and continue. Categories: foundation, interaction, states, accessibility, forms, production-polish. Do not use `--apply`, `setup`, `mcp`, and do not install its hook, skill or MCP: this step is read-only. Each item = one gap with rule id and `file:line`; critical/high → high priority, medium → medium, low → low; list duplicates of other diagnoses once; animation items merge into animation fixes.
5. **Worst-case data** (`stress-mobile.md` §1): overflow, truncation, empty states, extreme data. Skip when no data-rendering component is in scope. **Layout shift** (§4): content that moves unprompted (fonts, images, async data, button labels, banners, hydration).
6. **Mobile** (`stress-mobile.md` §2): only when `mobile` is true.
7. **Sonner** (`stress-mobile.md` §3): only when `uses_sonner` is true. shadcn/ui's toast component wraps Sonner, so shadcn projects usually qualify. **AI UX** (`ai-ux.md`): only when `uses_ai` is true.
8. **Legacy scan** (full mode only; `modern-web-guidance.md` §4): read-only leads for outdated web patterns. **Performance** (`motion-audit.md` §A): measure and compare with `up-design/perf-baseline.md`. Probe `resources` per `rendered-checks.md` §3 join the same comparison.
9. **Removal proposals** (`motion-audit.md` §B): list animations to remove; proposals only. The atmosphere motion dial feeds the gate but never excuses keeping an item. "Kept but poorly done" items go to the next step. Skip when no animation is in scope.
10. **Audit of existing motion** (`motion-audit.md` §C; skip when no animation is in scope): input = the "kept but poorly done" items, the animation gaps queued so far, and ux-rules §7 and §12.
11. **Missing motion** (`motion-audit.md` §D): full mode only, and only as far as the atmosphere motion dial allows, because finding missing motion needs the whole app. Input = queued "missing motion" items (incl. shadscan interaction / states) and ux-rules §7 and §12.
12. **Preserve list**: pick at most 5 things this project does well, each with where it is, the specific trait that makes it work (a deliberate non-default choice, a well-judged motion, a clear hierarchy), and the value or behavior that must not change. Observation, not a rule: it is not written to DESIGN.md, and it protects taste only, never a ux-rules gap, an accessibility failure or a removal-gate Delete (note any such conflict in the report). A strong design with little to fix is a valid outcome; do not invent findings.
13. Fill the diagnosis results into the report sections 「UX 規則」「診斷」(incl. 「系統一致性」)「設計建議（未套用）」, sorted by priority into the fix list.

### 3. Fix and optimize

Run right after the diagnosis sections are written; do not ask the user: they want a one-shot flow, and the report is a record for later inspection, not an approval request.

1. Execute in list order: stability (UX rule gaps, static-design auto-fix items, non-animation shadscan items) → remove animations → performance → adjust and add animations. Edit in-scope files only; use the project's existing tokens (project uses tokens → no hard-coded colors). A defect that lives in a shadcn `components/ui/*` primitive is fixed there once in full mode rather than overridden at each call site, and the report lists those edits separately; in quick mode a primitive outside the scope is reported, not edited. A fix that would change a preserved value or behavior is not applied; list it under 「設計建議（未套用）」 with the conflict (exact token swaps change no pixel and are fine). Fixes involving platform features first consult "modern-web-guidance". Probe-driven fixes (image sizes, `href="#"` buttons, contrast tokens, tap targets) follow `rendered-checks.md` §4.
2. Bucket: a fix that edits animation or transition code is an animation fix; adding a reduced-motion branch or an `autoPlay` / `muted` attribute is 「穩定性」. Stability fixes do not touch animation or transition code; removal only subtracts and does not add or retune motion, so each phase stays inspectable on its own. Items needing an animation library, new dependency, new route or new component are not done; list in 「未解決」. Follow AdSense policy for ad slots: do not move or disguise ad blocks as content or bait clicks.
3. Implement animation per `references/motion-build.md`. Use springs and physical-feel motion only where truly needed, so the whole UI does not overbounce. Toast fixes follow `stress-mobile.md` §3.
4. Many independent list items → may delegate to sub-agents in parallel.

### 4. Verify

1. Review this run's animation per `references/motion-review.md` (skip when this run added or changed no animation): only animation added or changed this run, against ux-rules §7 and §12. Blocked → back to step 3, max 2 retries; still failing → list as unresolved. Do not lower the standard to pass: an honest 「未解決」 in the report beats a fake pass.
2. Re-measure performance per `motion-audit.md` §A. Regression → list in report; no overall regression → update `up-design/perf-baseline.md` per `assets/perf-baseline-template.md` (first write creates it from the template), so the next run's baseline only improves.
3. Screen acceptance: recapture per "Screen verification" and compare with the step 2 baseline for layout regressions from this run. Any regression below (screenshots, probe, layout shift) → fix once and recapture; still regressing → unresolved, no further loop.
   - Preserve list: check every item against the baseline screenshots and probe output. Changed → revert once; still different → 「未解決」. Record the result in the report's 「保留」 table.
   - Walk: repeat `rendered-checks.md` §0 step 6; a new console error or failed request is a regression.
   - Probe: rerun with the identical command, compare finding counts per section (`rendered-checks.md` §1), fill the report's 「渲染實測」.
   - Layout shift: re-read the scores with the same method (`stress-mobile.md` §4); a higher score or a new moved element is a regression.
   - shadscan items fixed → rerun the same command, compare score and remaining items.
4. Project has lint or typecheck command → run each once. Fix errors caused by this run; pre-existing errors are not handled, only recorded in the report.

### 5. Distill rules

Every run may expose preferences the project has not written down. Write them as rules so the next run and everyday agents obey automatically.

1. Follow `references/rule-routing.md` to collect, filter, generalize and choose the location. Write without stopping for approval: the user wants a one-shot flow, and every rule change is listed in the report for later inspection and revert.
2. Rule sources are the user only: this run's corrections, edits, confirmed choices, and preferences attached to the trigger (an atmosphere value or scale the user states goes to `DESIGN.md › Atmosphere`). A run where the user expressed no preference writes no rule; that is normal.
   - Observation, never a rule source: the inventory and an inferred atmosphere in `system.json` (`system-drift.md` §5), and the preserve list (a preserved item the user would want kept goes to 「建議規則（未寫入）」).
   - The agent's own judgment (`motion-review` block reasons, recurring problems; `rule-routing.md` §1): list only in 「建議規則（未寫入）」.
   - A user's 「這是誤報／故意的」 about one specific finding is not a rule: append `{check, target, reason, date}` to `up-design/waivers.json` (reason at least 12 characters, in the user's words) and list it in 「規則變更」.
3. Location per the decision tree in `rule-routing.md` §3: lint first, else a **DESIGN.md** section, else a **project skill**.
4. Only when this run wrote to DESIGN.md: ensure `CLAUDE.md` or `AGENTS.md` points to it (`rule-routing.md` §6). No rule written → create no DESIGN.md, CLAUDE.md or AGENTS.md.
5. Rules must be concrete and executable ("modal enter uses ease-out, duration ≤200ms", not "animation should feel natural").

### 6. Wrap up

1. Complete the remaining report sections.
2. Run:

   ```bash
   node <skill-dir>/scripts/finish_run.mjs --mode <quick|full>
   ```

   It writes the current HEAD hash and time to `up-design/last-run.json`.

3. Reply to the user: report path, fix count, unresolved items, which rules were added or fixed and where.

## Boundaries

Each boundary exists so the user can inspect and trust what a one-shot run did.

- **No git write operations** (commit, branch, stash, merge, push): the user inspects the working tree and commits themselves; the report lists changed files per phase to make split commits easy.
- **Edit in-scope files only.** Exceptions are files this skill maintains: lint config, `DESIGN.md`, `.claude/skills/design-*/`, `CLAUDE.md` / `AGENTS.md` (only the one pointer line to DESIGN.md), `.gitignore`, `./up-design/`. Out-of-scope problems go in the report only — in quick mode, touching files the user did not expect makes this run's changes hard to inspect.
- **Keep `./up-design/` under version control** so rules and baselines are shared across machines and members; do not add it to `.gitignore`. `last-run.json` is written only by `finish_run.mjs`, not by hand, because a hand edit breaks the quick/full decision; old reports are history, do not delete.
- **Waivers are the user's call**: only an explicit 「誤報」/「故意的」 from the user adds an entry to `up-design/waivers.json`; the agent never waives a finding it finds inconvenient. Never write waivers for ux-rules gaps that are accessibility failures.
- **No new dependencies**: no animation library, lint tool, bottom-sheet or gesture package. Read-only `npx -y` runners (`@shadscan/cli`, `modern-web-guidance`) are allowed because they add nothing to the project. Items needing a new package go in 「未解決」. 「未解決」 suggestions name the installed equivalent first (e.g. Vaul, react-window); otherwise drawer/bottom sheet → Base UI Drawer, toast → Sonner, ⌘K → cmdk, OTP → input-otp, animated numbers → NumberFlow, 1,000+ rows → Virtuoso, drag-to-reorder → dnd kit, springs/layout/exit → motion, hand-rolled dropdown/dialog focus → Base UI.
- **ux-rules and criteria are diagnostic baselines, not user preferences**: do not write them to DESIGN.md or lint; only preferences the user expressed go through step 5. The same holds for `up-design/system.json`: it records what the project does, not what the user wants.
- **AI and permission fixes stay local**: `aria-live` / `aria-busy`, reduced-motion branches and wording are auto-fix; a stop control, confirm dialog or a trigger button for a permission request is a new component and goes to 「未解決」 (`ai-ux.md` §2; permission prompts: `ux-rules.md` §9).
- **Drift and spacing auto-fix are exact-value token swaps only** (`system-drift.md` §3); anything that changes a pixel is a suggestion.
- Time always Asia/Taipei (UTC+8).
