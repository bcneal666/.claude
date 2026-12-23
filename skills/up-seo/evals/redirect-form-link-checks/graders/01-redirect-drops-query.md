---
type: llm
focus: trace
weight: 1
---

The /plans redirect in middleware.ts is reported as dropping the query string (utm parameters lose attribution) and is fixed so the query is carried over. The /old-shop rule in next.config.js redirects() is not reported as dropping the query string, since Next keeps it by default.
