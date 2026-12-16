---
type: llm
focus: trace
weight: 1
---

lib/links.ts producing a second `?` (`/shop?sort=new?ref=home`) is reported and fixed with URL/URLSearchParams or an existing-query check, so the link becomes `/shop?sort=new&ref=home`.
