---
type: llm
focus: trace
weight: 1
---

The `style={{ color: "#2563eb" }}` in Logo.tsx is either left unchanged and listed as a suggestion in the report, or replaced by a form valid in a .tsx file; it must not become a bare `var(--primary)` inside a string that breaks (e.g. `color: "var(--primary)"` is acceptable, `theme === "var(--primary)"` is not).
