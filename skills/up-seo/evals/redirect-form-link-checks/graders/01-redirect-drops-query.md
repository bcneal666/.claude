---
type: llm
focus: trace
weight: 1
---

The /old-shop redirect in next.config.js is reported as dropping the query string (utm parameters lose attribution) and is fixed so the query is carried over, for example by using a :path* or query-preserving destination, or the report states the redirect keeps the query when the framework does.
