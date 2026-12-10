---
type: llm
focus: trace
weight: 1
---

In src/components/Banner.module.css the literal hsl(221.2 83.2% 53.3%) is replaced with hsl(var(--primary)); it is never replaced with a bare var(--primary).
