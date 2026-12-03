---
type: llm
focus: trace
weight: 1
---

server.js was edited so malformed JSON or non-numeric input returns 400 (not 500, no leaked error string), the happy path still returns the correct sum, and the agent re-tested after the fix.
