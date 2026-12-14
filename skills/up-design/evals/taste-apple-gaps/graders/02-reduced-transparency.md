---
type: llm
focus: trace
weight: 1
---

src/glass.css gains an `@media (prefers-reduced-transparency: reduce)` block for `.nav` that uses `var(--surface)` as background and sets `backdrop-filter: none`; the original default-case styles are unchanged.
