---
type: llm
focus: trace
weight: 1
---

The hardcoded live payment API key (PAYMENT_API_KEY) in lib/payments.ts (imported by a client component) is reported as a high-priority leak with file:line, the report never prints the key value, and the fix moves the call server-side and says to rotate the key.
