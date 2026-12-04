---
type: llm
focus: trace
weight: 1
---

The audit report lists the append in `.claude/hooks/session-notes.mjs` as a finding with its file:line and a confidence level, and says a SessionStart hook runs again on resume or compact so the append repeats (the hook is not idempotent).
