# Root docs (steps 1 and 6)

Five project-root docs, checked every run: `CLAUDE.md`, `DESIGN.md`, `REVIEW.md`, `PRODUCT.md`, `SECURITY.md`.

## Create or keep

- Missing → create it, in `--lng` language. Existing → never overwrite; edit per the table.
- Project root is `~/.claude` → create none; handle existing files only, report 「略過（使用者層級設定 repo）」.
- An equivalent exists → create no root duplicate: `./.claude/CLAUDE.md`, `.github/SECURITY.md`, `docs/SECURITY.md`. The two `SECURITY.md` locations: note in report, do not edit.

| File          | Draft from (when missing)                                                                         | Existing file                         |
| ------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `CLAUDE.md`   | package manager, build / test / lint commands that exist, non-obvious layout                      | steps 2–6                             |
| `DESIGN.md`   | tokens, type scale, spacing, breakpoints found in code; up-design skeleton (§ DESIGN.md)          | fact check, compress, translate prose |
| `REVIEW.md`   | CI checks, lint / test commands, generated and vendored paths                                     | steps 2, 3, 5, 6                      |
| `PRODUCT.md`  | README, manifest `description`, routes and feature entry points                                   | fact check, translate; no compression |
| `SECURITY.md` | contact already published in the project, released versions, auth and secret handling in the code | fact check, translate; no compression |

## Drafting rules

- Every sentence traces to a file read this run. Not found → write `unknown` and list it in the report. Never guess a security contact, response time, supported versions or target users.
- No personal data (git author email, user name) and no secret values.
- Only sections that have content; no empty headings. A new file records what the project does now; no behavior rules the project does not already state or enforce (CI, lint config, scripts).

## DESIGN.md

- Skeleton: `# Design Rules`, then these headings in this order, only those with content: Surfaces · Color · Typography · Spacing & layout · Motion · Interaction · Copy. Headings stay English whatever `--lng` says (`/up-design` finds sections by them).
- Observed values only, each with `<!-- YYYY-MM-DD: observed from <path> -->`. No Atmosphere section, nothing phrased as a user preference.
- No UI in the project → H1 plus one line saying so.
