#!/usr/bin/env node
// PreToolUse hook (Bash): deny git commit / push when the command contains a private key.
// Why: the allow list lets git commit and push run without confirmation.
import { readFileSync } from "node:fs";

let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {}
const cmd = input.tool_input?.command ?? "";
if (/git (commit|push)/.test(cmd) && /-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(cmd)) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: "Blocked: the command contains a private key.",
      },
    }),
  );
}
