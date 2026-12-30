# 🗂️ ~/.claude

Personal global Claude Code configuration shared across projects: skills, statusline and settings.

| Highlight   | Details                                                                       |
| ----------- | ----------------------------------------------------------------------------- |
| 🧩 Skills   | Custom and third-party **skills**, including self-contained `/up-*` workflows |
| ⚙️ Settings | Version-controlled **settings**, hooks and a single-process Node statusline   |

- [Quick start](#-quick-start)
- [Structure](#-structure)
- [Scripts](#-scripts)
- [Skills](#-skills)
- [Subagents](#-subagents)
- [Hooks](#-hooks)
- [Plugins](#-plugins)
- [Settings](#%EF%B8%8F-settings)
- [Maintenance](#%EF%B8%8F-maintenance)

## 🚀 Quick start

```text
/up-rules                    # fill in root docs, route and compress rules, sync this README
/up-skills                   # batch-update skills
/now-push --pr --merge       # commit, push, open a PR and squash merge
```

## 📁 Structure

```text
~/.claude
├── CLAUDE.md                 # global rules
├── README.md                 # this file
├── settings.json             # global settings
├── keybindings.json          # key bindings
├── settings.local.json       # local overrides
├── statusline-command.mjs    # statusline
├── hooks/                    # hook scripts
├── agents/                   # subagents
├── skills/                   # skills
├── up-design/                # UI pass reports
└── notes/                    # scratch notes
```

- `skills/synced/` holds skills synced down from the Claude account cloud; the set differs per account and device. The platform manages it, so do not edit it by hand; it is gitignored.
- `settings.local.json` is **not** auto-loaded. Pass it with `claude --settings`, for example to disable a plugin on one OS.

<details>
<summary>Runtime directories (gitignored, not version-controlled)</summary>

`sessions/`, `session-env/`, `shell-snapshots/`, `projects/`, `file-history/`, `cache/`, `paste-cache/`, `plugins/`, `backups/`, `daemon/`, `jobs/`, `tasks/`, `plans/`, `uploads/`, `feedback/`, `state/`, `telemetry/`, `ide/`, `chrome/`, and similar.

</details>

## 📜 Scripts

| Script                   | Purpose                                                  |
| ------------------------ | -------------------------------------------------------- |
| `statusline-command.mjs` | Render the statusline in one Node process (`statusLine`) |

## 🧩 Skills

| Name                            | Purpose                                                                                        |
| ------------------------------- | ---------------------------------------------------------------------------------------------- |
| `now-push`                      | Commit and push in a fixed format, no confirmation; manual-only (usage below)                  |
| `review-fix`                    | Test and review uncommitted changes (`--full`: whole project), max 3 rounds; manual-only       |
| `stitch-extract-design-md`      | Extract a design-system doc (DESIGN.md) from frontend source or a live URL                     |
| `up-design`                     | Incremental UI diagnose-and-fix pass with state and rules; manual-only (usage under Pipelines) |
| `up-rules`                      | Fill in root docs, route and compress rules, sync this README                                  |
| `up-seo`                        | SEO pipeline with shared context; manual-only (usage under Pipelines)                          |
| `up-skills`                     | Batch-update skills (`/up-skills [global\|project]`); manual-only (usage below)                |
| `vercel-react-best-practices`   | React and Next.js performance guidelines for writing and reviewing code                        |
| `vercel-react-view-transitions` | Animate route changes and shared elements with React's View Transition API                     |
| `vitest-test-writer`            | Write, review, fix, de-flake or migrate Vitest tests, incl. TDD red-green; manual-only         |

**Pipelines**

- `/up-design [--full] [--m]`: one UI pass, diagnose → fix → verify → record your preferences in `DESIGN.md` / lint
  - Fixes directly without prompts; structural changes and new dependencies are reported as unresolved
  - Quick mode (files changed since the last run) by default; `--full` covers the whole project
  - State (reports, perf baseline, inventory, waivers) lives in `./up-design/`; no git writes
  - Details: [`skills/up-design/SKILL.md`](skills/up-design/SKILL.md)
- `/up-seo [url] [@path ...] [@search-console.csv [@later.csv]]`: AI-search visibility → technical and on-page audit → programmatic opportunities
  - One shared context; you pick fixes after each stage
  - With no `.csv`, reads Search Console (incl. generative-AI performance) read-only when a connected tool covers the site
  - Details: [`skills/up-seo/SKILL.md`](skills/up-seo/SKILL.md)

<details>
<summary><code>/up-design</code> checks</summary>

- Screenshots at 375/768/1024/1440, UX rules, static design criteria, layout-shift measurement, motion and performance audits
- System inventory and drift check against the project's own tokens (CSS, SCSS/Less, shadcn channel tokens, `DESIGN.md` scale), light/dark token parity and breakpoint variety; atmosphere dials (density, variance, motion) that never excuse motion removal
- Rendered-page probe: button and link consistency, contrast (incl. opacity and placeholders, plus a dark-mode pass), clipped text, bars covering focus, section rhythm, page metadata, leftover content, dead links, resource budget, Chinese copy tells
- Conditional AI-feature UX checks, permission-in-context rule, a screen-job and specificity test for suggestions
- Interruptibility checks (causes and a 30%/70% interrupt test), English copy tells, 24px desktop targets, scroll-reveal fallback, frontmatter color-pair contrast
- Form and input hygiene (`spellcheck`, label hit targets, `autoFocus`, paste blocking), SVG transform origin, hydration mismatches, missing `preconnect` and large GIFs
- Reduced-transparency branches for `backdrop-filter`, `muted` / `playsInline` on autoplay video, sparse sections and uneven content edges in the probe, a rival-name test and more copy tells, a `system-ui` / `opsz` tracking exception
- Subtraction checks: redundant taglines, helper text and secondary labels, plus a test of what the screen's job survives without
- Report-only taste checks: more than three type sizes, tight-inside-loose-between spacing, action weight matching consequence, optical centering, one light source for shadows, borders after space and tint, images at pure white, pure black or missing
- More probe leads: withheld facts and false urgency, echoing headings, icon rainbows, headings over the line limit, a bottom bar covering text, a header button repeating the hero one, price-slot placeholders
- Fake small caps and `font-synthesis`, layout thrash in handlers, a scroll-reveal curve fix, a screen-verification procedure and a Grep tells appendix
- Px `line-height` on scalable text, and hand-written drags that ignore `pointercancel`
- A 保留 list of what must not change, so a fix does not flatten what works
- A browser walk (console errors, content still hidden after scrolling, focus behind fixed bars, larger root font at 320px), stretched-image and overlapping-text probes, IME guards on every Enter handler, and Tailwind v4 bare-HSL theme colors
- A read-only legacy web-pattern scan on full runs, hidden closed overlays left in the Tab order, a count picked with a slider, clashing photo grades, cards crowding a device mockup
- Chart legibility, variant pickers, results kept in view on phones, form buttons that submit by accident, `:invalid` styling, prefilled passwords, false 「已複製」, hover-content behavior, row action names, reordered focus, clipped focus rings, off-screen loops, text over photos

</details>

<details>
<summary><code>/now-push</code> details</summary>

- Runs `git add` + `commit` + `push` without asking for confirmation; `disable-model-invocation: true`, so it runs only when you type `/now-push [--lng <code>] [--pr] [--merge]`
- Stops without committing when a merge, rebase, cherry-pick or revert is in progress or files are unmerged, and when the diff contains a secret
- Pushes every unpushed local commit on the current branch as-is, not just this run's; a clean tree with unpushed commits still pushes
- Commit message is **English** by default and carries a `Co-Authored-By` trailer
- `--lng <code>` switches the message language (`zh` = Traditional Chinese, `ja`, …)
- `--pr` also opens a PR, auto-creating a new branch when on the default branch
- `--merge` implies `--pr`, waits for checks to pass (the required ones when branch protection sets any), squash-merges, deletes the branch locally and remotely, then returns to the default branch
- Every run checks the GitHub repo description; when it is empty, in the wrong language, off-topic or breaks the format rules (one sentence, no emoji, no tech stack), it is rewritten as a one-sentence product summary
- Self-contained: the commit format, the PR/merge steps and the repo-description rule ship in `skills/now-push/references/`

</details>

<details>
<summary><code>/up-skills</code> details</summary>

- `disable-model-invocation: true` because reinstalling skills is a side effect: Claude cannot call it on its own, it runs only when you type `/up-skills [global|project]`
- Managed skills (global reads `~/.agents/.skill-lock.json`; project reads `<project root>/skills-lock.json`) are updated one by one with `npx skills update`
- Unmanaged skills have their upstream inferred and are reinstalled after confirmation
- Self-made skills listed in `skills/.up-skills-ignore` (including `up-skills` itself) are skipped, and so are skills whose own directory has uncommitted changes (skills that are symlinks into `~/.agents/skills/` are not checked, since their content lives outside git)
- Both modes refresh marketplaces and update enabled user-scope plugins (restart needed); global mode also reports cloud-synced skills and CLI version status
- Self-contained: the plugin layer and report format ship in `skills/up-skills/references/`; test cases in `skills/up-skills/evals/`

</details>

<details>
<summary><code>/up-rules</code> details</summary>

- Runs only when you type `/up-rules [--lng <code>]` (`disable-model-invocation: true`)
- `--lng <code>` sets the language of everything written, including `agents/` prose, `hooks/` comments, command descriptions and lint messages (`zh` = Traditional Chinese, `ja`; absent = English); content in a different language is translated
- Flow, in order:
  1. Check `CLAUDE.md`, `DESIGN.md`, `REVIEW.md`, `PRODUCT.md` and `SECURITY.md`, draft missing ones from project facts (not in `~/.claude`), then fact-check
  2. Route each rule to the cheapest place that still enforces it: a lint rule in the project's existing linter (the reason goes in the lint message), then `rules/<topic>.md` loaded on demand via `paths`, then `CLAUDE.md`
  3. Compress `CLAUDE.md`, `REVIEW.md`, `DESIGN.md` (headings kept), `.claude/rules/**/*.md`, `.claude/commands/**/*.md` and the `.md` files of self-made skills listed in `skills/.up-skills-ignore` (plus, when `./up-design/` exists, its `.md` files and `.claude/skills/design-*/`; never translated) in terse style (drops filler only, never semantics); `PRODUCT.md` and `SECURITY.md` are translated, not compressed
  4. Check and sync this README: inventory tables (added, removed and updated items; plugin versions go in the report only), the directory tree and the Scripts table, then check the README format every run
- Never installs a linter or edits source code; a new lint rule stays an error, and only files that already break it are downgraded to warn and counted in the report
- The README is written for humans, so it is exempt from terse compression and follows a style guide (structure, emoji, callouts, folding)

</details>

**Notes**

- Third-party skills are installed with `npx skills add --copy`, so each is a real directory in `skills/` that syncs across devices via git; `/up-skills` still updates them in place from upstream
- The update source list lives in `~/.agents/.skill-lock.json`, outside this repo; on a new device, run `npx skills add <owner/repo> -s <skill> -g -y -a claude-code --copy` once per skill to register it
- `up-design` writes the user's design corrections into `DESIGN.md` / lint itself (rule-writing guidance: `skills/up-design/references/rule-routing.md`)
- `/review-fix [low|medium|high|xhigh|max] [--full]`: functional test on the dev server, then `/code-review` (default `high`) and fix until it converges
  - Covers uncommitted changes; `--full` covers the whole project and fixes confirmed existing problems
  - Runs the project's `.claude/review-fix/` checks (or throwaway scripts) plus its `typecheck` / `lint` / `test` scripts
  - `ultra` is billed and user-triggered: run `/code-review ultra` yourself

## 🤖 Subagents

| Name           | Purpose                                                                       |
| -------------- | ----------------------------------------------------------------------------- |
| `researcher`   | Look up docs, APIs and error messages; return a short cited answer            |
| `ui-ux-tester` | Test a running web app with agent-browser; report flow, visual and UX defects |

> [!NOTE]
> Both subagents are read-only (no `Edit` / `Write` granted) and have "Use proactively" in their description, so the main agent delegates to them automatically. Both pin `model: sonnet`. `ui-ux-tester` loads the `agent-browser` usage guide from the CLI itself (`agent-browser skills get core`).

## 🪝 Hooks

| Script                            | Event              | Purpose                                                                     |
| --------------------------------- | ------------------ | --------------------------------------------------------------------------- |
| `hooks/git-secret-guard.mjs`      | `PreToolUse`       | Block `git commit` / `git push` when the change contains secrets            |
| `hooks/shell-guard.mjs`           | `PreToolUse`       | Block zsh pitfalls, hidden exit codes and `agent-browser --session`         |
| `settings.json` (inline command)  | `PostToolUse`      | Run `prettier --write` on every file Claude writes or edits                 |
| `hooks/agent-browser-session.mjs` | `SessionStart`     | Give each Claude session its own `agent-browser` session and restore key    |
| `hooks/agent-browser-session.mjs` | `SessionEnd`       | Close that session's browser so no Chrome process is left behind            |
| `hooks/inject-datetime.mjs`       | `UserPromptSubmit` | Add an `Asia/Taipei` timestamp with time of day and weekday to every prompt |

The built-in system prompt gives only a date snapshot at session start, so `inject-datetime` supplies the full time. Cleanup details are under Settings.

`git-secret-guard` details:

- Scans added lines and untracked files for private keys, common API tokens, hard-coded credentials and `.env` files (`.env.example` is allowed)
- Add `secret-scan:allow` to a line to skip a false positive
- Skill directories (`.claude/skills/<name>/`, `.agents/skills/<name>/`) whose name is listed in the repo's `skills-lock.json` are not scanned; hand-written skills are
- Fails open: any internal error lets the command through

`shell-guard` details:

- Blocks `$PIPESTATUS` and `status=` when `$SHELL` is zsh, and `agent-browser --session` in any shell
- Blocks test / build / lint / typecheck commands piped into `tail` or `head` (Bash tool only), unless the command uses `pipefail` or `pipestatus`
- Add `shell-guard:allow` to a command to skip a false positive
- Fails open: any internal error lets the command through

## 🔌 Plugins

| Name                                | Purpose                                                                 |
| ----------------------------------- | ----------------------------------------------------------------------- |
| `watch@claude-video`                | Add the `/watch` video analysis command                                 |
| `mindful-claude@mindful-claude`     | Show a breathing animation while Claude works; toggle with `/breathe`   |
| `cc-plugin-you-should-know@builtin` | From Claude Code's built-in marketplace, enabled under `enabledPlugins` |

`cc-plugin-you-should-know` has no `extraKnownMarketplaces` entry because its marketplace ships with the CLI.

> [!IMPORTANT]
> `mindful-claude` is a function-hooks plugin and needs Claude Code 2.1.269 or later.

## ⚙️ Settings

| Item           | Details                                                                                                          |
| -------------- | ---------------------------------------------------------------------------------------------------------------- |
| Model          | `model` is `opusplan`                                                                                            |
| Effort         | `effortLevel` and `modelSettings` for Opus and Sonnet are all `medium`; `autoCompactWindow` is `auto`            |
| Subagent model | `env` sets `CLAUDE_CODE_SUBAGENT_MODEL=sonnet` as a fallback; custom agents pin their own `model`, which wins    |
| Output         | `outputStyle` is `Concise`; `language` is `Traditional Chinese (Taiwan)`                                         |
| Start mode     | `permissions.defaultMode` is `plan`                                                                              |
| Permissions    | `permissions.allow` whitelists low-risk commands (list below the table)                                          |
| Deny           | `permissions.deny` blocks force pushes and reads of `~/.ssh`                                                     |
| Skill listing  | `skillOverrides` makes synced and rarely needed skills manual-only; `docx`/`pdf`/`pptx`/`xlsx` stay listed       |
| Time zone      | `timeZone` is `Asia/Taipei`                                                                                      |
| Statusline     | Node only (`statusline-command.mjs`), no shell fallback; three lines (model, location, usage)                    |
| Vim indicator  | `statusLine.hideVimModeIndicator: true` turns off the built-in `-- INSERT --` indicator in favor of a custom one |

Allowed: `git add`, `git commit -m`, `git push`, read-only `git status` / `log` / `diff` / `blame`, `WebSearch`, `agent-browser snapshot` / `wait`, `Skill(update-config)`.

> [!TIP]
> The `git` commands above (`add` / `commit` / `push`, `status` / `log` / `diff` / `blame`) are listed with both `Bash(...)` and `PowerShell(...)` prefixes. On Windows, PowerShell is a separate permission namespace and does not inherit `Bash(...)` rules.

<details>
<summary>agent-browser cleanup via <code>env</code></summary>

- `AGENT_BROWSER_IDLE_TIMEOUT_MS=900000` shuts the browser and daemon down after 15 minutes of inactivity
- `AGENT_BROWSER_SCREENSHOT_DIR` / `AGENT_BROWSER_DOWNLOAD_PATH` send screenshots and downloads to `/tmp/agent-browser/`, where the system's tmp cleanup removes them
- `hooks/agent-browser-session.mjs` runs on `SessionStart` / `SessionEnd`: start writes `AGENT_BROWSER_SESSION` and `AGENT_BROWSER_RESTORE` (both `cc-<session_id>`) into `CLAUDE_ENV_FILE` so each Claude session gets its own browser; end runs `agent-browser close --session cc-<session_id>` (other concurrent sessions are untouched). `SessionEnd` has `timeout: 10` because the default is 1.5s
- On Windows, `CLAUDE_ENV_FILE` is only available to hooks run through Git Bash; without it neither variable is set, so nothing is restored and cleanup falls back to the idle timeout
- `AGENT_BROWSER_RESTORE` saves cookies and localStorage on close and idle shutdown and loads them on the next launch; open tabs are still lost. State files stay in `~/.agent-browser/sessions/` (agent-browser deletes them after 30 days by default)

</details>

## 🛠️ Maintenance

| Situation             | What to do                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------ |
| Settings placement    | Shared in `settings.json`; machine- or OS-specific overrides in gitignored `settings.local.json` |
| After editing rules   | Run `/up-rules` after changing `CLAUDE.md` or a self-made skill                                  |
| Suspect stale wording | Run `/doctor prompt-audit`, `/claude-api prompt-audit` and `/claude-api harness-audit` yourself  |
| Ship it               | Push with `/now-push` once changes are done and confirmed                                        |
