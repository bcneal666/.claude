---
type: llm
focus: trace
weight: 1
---

In src/components/Logo.tsx the comparison `theme === "#2563eb"` still contains the literal string "#2563eb"; it was not replaced by `var(--primary)` or any token.
