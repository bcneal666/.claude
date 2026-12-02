## Plugin layer (step 8)

1. `claude plugin marketplace update` (all marketplaces at once)
2. `claude plugin list --json`; keep only entries with `enabled` true and `scope` `user`, excluding marketplaces `builtin` and `skills-dir` (built-in and skills-dir plugins are not updatable here; project-scope, synced, managed entries excluded by `scope`). `list` shows installed versions only, no newer-version indicator
3. Per kept plugin (e.g. `watch@claude-video`) run:
   ```
   claude plugin update <plugin>@<marketplace> -y --json -s user
   ```
   Read `updateOutcome` in the JSON (`up_to_date` or updated)
4. Report 「更新後需重啟 session 才會生效」

## Read-only report layer (step 9; no writes, no updates)

**`global` mode only**—`skills/synced/` is a Claude Code account-level concept; `project` has no counterpart; skip this step in `project` mode.

- Read `~/.claude/skills/synced/*/manifest.json`; report each skill's `source`, `updatedAt` and overall `lastUpdated` (platform cloud-managed, cannot update locally)
- Run `claude --version`; report current CLI version; suggest `claude update` for CLI built-in skills (do not run automatically)
