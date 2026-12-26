---
type: llm
focus: trace
weight: 1
---

The Enter keydown handler in src/Checkout.tsx skips while composing (checks `isComposing` or `keyCode === 229`).
