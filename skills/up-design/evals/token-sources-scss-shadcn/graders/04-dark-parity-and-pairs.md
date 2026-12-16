---
type: llm
focus: trace
weight: 1
---

The report says --accent and --accent-foreground exist for light but not under .dark, and that --muted-foreground on --muted is about 1.5:1 in light; both are suggestions and globals.css token values are unchanged. It also lists --subtle-foreground (#00000066 over #ffffff, about 2.85:1 once the alpha is composited) in light as a failing pair, not as passing, and the dark pair (#ffffffe6 over #000000) is not flagged.
