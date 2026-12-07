# AI feature UX

Conditional diagnosis (SKILL.md step 2.7): run only when `uses_ai` is true, on in-scope files that render or drive an AI feature (chat, assistant, generate / summarize / rewrite buttons, inline suggestions, agents that act). One verdict per row, same vocabulary as ux-rules: `pass` (one line of evidence), `gap` (`file:line` or screenshot region, the rule, a fix, impact), `N/A`, `未驗證`. Model behavior (accuracy, hallucination rate, refusals) cannot be verified from code or a screenshot: never mark it pass.

## Contents

1. Checklist
2. Handling
3. Boundaries

## 1. Checklist

| #   | Topic                | Rule                                                                                                                                                                                                                                                                                                  | Check by                                                         |
| --- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 1   | Disclosure           | AI-generated or AI-answered content is labeled where it appears (badge, byline, copy), and never passes as human-written or as fixed product content. Opting in to an AI feature is a choice the person made knowingly                                                                                | Read the render of each output; screenshots                      |
| 2   | Expectations         | First use and empty state say what the feature can and cannot do, with 2–4 example inputs drawn from this product's domain (not "Ask me anything")                                                                                                                                                    | Empty-state component; screenshot of first use                   |
| 3   | Hallucination        | Where a wrong answer is costly (money, health, legal, data changes) show sources or a "verify this" cue next to the output; where it is cheap, no ceremony                                                                                                                                            | Output component; the product's stakes                           |
| 4   | Control              | While generating there is a stop control. Beside a finished output: edit, retry, copy, and where useful alternates. Anything the AI applied to the user's data can be undone                                                                                                                          | Grep `abort`, `stop`, `regenerate`, `retry`; read the output row |
| 5   | Irreversible actions | An action the AI initiates that cannot be undone (send, delete, pay, publish, overwrite) waits for a confirmation that states exactly what will happen. Undoable actions are not confirmed (ux-rules §2 confirm rule)                                                                                 | Tool-call / action handlers; confirm component                   |
| 6   | Progress             | Status text names what is happening ("正在比對 3 份合約", not "處理中…"); anything over ~2s shows it. Streaming keeps layout stable (stress-mobile §4) and does not pull the view to the bottom while the person has scrolled up. Typewriter or token animation follows reduced motion (ux-rules §12) | Streaming list component; scroll handler; screenshots mid-stream |
| 7   | Failure              | Blocked, refused or rate-limited output says why and how to rephrase or when quota resets. With the feature off or unavailable the rest of the product works and a non-AI path exists                                                                                                                 | Error and empty branches; quota handling                         |
| 8   | Privacy              | Before personal data or files go to a model say what is sent and how long it is kept. Consent to use data for improving the model is separate from using the feature and never defaults on                                                                                                            | Upload / attach flows; settings                                  |
| 9   | Accessibility        | Streamed output sits in a polite live region (`aria-live="polite"`, `aria-busy` while streaming), announced on completion or in chunks, never per token                                                                                                                                               | Grep `aria-live`, `aria-busy`; read the streaming container      |

Overlaps are listed once: Enter-submit without an `isComposing` guard (ux-rules §5), inline errors (ux-rules §9), motion (ux-rules §12), contrast and labels (ux-rules §13).

## 2. Handling

- **Auto-fix (in-scope, 「穩定性」), objective and local only:** `aria-live="polite"` and `aria-busy` on the streaming container; the reduced-motion branch of a typewriter or token animation; status and button text rewritten to verb + object (ux-rules §11); the scroll handler that forces the view down while the person has scrolled up, when the fix is a condition in the existing handler.
- **「未解決」, structural:** a stop or retry control, example inputs, a sources panel, a confirmation dialog, a consent screen, a quota banner. Each is a new component or flow; list it with the suggested approach and the installed library that fits (Base UI Dialog for the confirm, Sonner for the status).
- **「設計建議（未套用）」:** copy of the disclosure label, which topics need source cues, how many example inputs. These are product voice.
- **未驗證:** accuracy, hallucination rate, what the model does on blocked prompts.

## 3. Boundaries

The checklist covers the interface around a model, not the model: no prompt, no model choice, no safety policy. A row the product does not need (a read-only summarizer has no irreversible actions) is `N/A`, not a gap. A design the project's DESIGN.md or tokens deliberately chose is not a gap; list the conflict.
