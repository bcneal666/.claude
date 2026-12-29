#!/usr/bin/env node
// PreToolUse hook (Bash / PowerShell): deny shell mistakes that CLAUDE.md used to only warn
// about.
//
//   - $PIPESTATUS: bash-only; zsh silently expands it to nothing
//   - status=...: read-only variable in zsh
//   - agent-browser --session: bypasses the per-session name (and cleanup) set
//     by agent-browser-session.mjs
//   - test/build/lint/typecheck piped into tail or head (Bash tool only): the
//     pipeline reports the exit code of tail/head, so failures look like success
//
// The two zsh rules apply only when $SHELL is zsh, because settings.json is
// shared with machines that run bash or PowerShell.
//
// False-positive escape hatch: a command containing `shell-guard:allow` is
// skipped.
//
// Hard rule: fail open — on any error exit 0 and never write to stderr.

import { readFileSync } from "node:fs";

const ALLOW_MARKER = "shell-guard:allow";

// Drop heredoc bodies: they are data (often another language), not commands.
function stripHeredocs(command) {
  const lines = command.split("\n");
  const out = [];
  const pending = [];
  for (const line of lines) {
    if (pending.length) {
      if (line.trim() === pending[0]) pending.shift();
      continue;
    }
    out.push(line);
    // `<<<` is a here-string and `1<<2` is arithmetic: neither opens a heredoc
    for (const m of line.matchAll(
      /(?<!<)<<-?(?!<)\s*\\?(["']?)([A-Za-z_]\w*)\1/g,
    )) {
      pending.push(m[2]);
    }
  }
  return out.join("\n");
}

// Blank out quoted text, comments and escaped characters so rules only see
// what the shell would act on. `keepDouble` leaves double-quoted text, where
// parameter expansion still happens.
function mask(command, { keepDouble = false } = {}) {
  let out = "";
  let quote = null;
  for (let i = 0; i < command.length; i++) {
    const ch = command[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
        out += ch;
      } else if (quote === '"' && ch === "\\") {
        i++;
        out += "__";
      } else {
        out += quote === '"' && keepDouble ? ch : "_";
      }
    } else if (ch === "\\") {
      // line continuation joins lines; any other escaped char is literal
      out += command[i + 1] === "\n" ? " " : "__";
      i++;
    } else if (ch === "'" || ch === '"') {
      quote = ch;
      out += ch;
    } else if (ch === "#" && (i === 0 || /[\s;&|(]/.test(command[i - 1]))) {
      while (i + 1 < command.length && command[i + 1] !== "\n") i++;
    } else {
      out += ch;
    }
  }
  return out;
}

// A stage that runs a test, build, lint or typecheck command. Anchored at the
// start of the stage, so `grep pytest` or `cat make.log` do not match.
const CHECK_STAGE = new RegExp(
  String.raw`^\s*(?:(?:then|do|else|if|!|\{|time|env|timeout(?:\s+-\S+)*\s+\d\S*)\s+|[A-Za-z_]\w*=\S*\s+)*` +
    String.raw`(?:(?:npx|bunx|pnpm\s+exec|yarn\s+exec|uv\s+run|poetry\s+run|pnpm(?=\s+(?:vitest|jest|tsc|eslint)\b))\s+(?:-\S+\s+)*)?` +
    "(?:" +
    [
      String.raw`(?:npm|pnpm|yarn|bun)\s+(?:(?:--filter|-F|--prefix|--workspace|-w|-C)(?:\s+|=)\S+\s+|-\S+\s+)*(?:run\s+)?(?:test|build|lint|typecheck)(?::[\w:-]+)?`,
      "vitest",
      "jest",
      "tsc",
      "eslint",
      "pytest",
      String.raw`python3?\s+-m\s+pytest`,
      String.raw`cargo\s+(?:test|build|clippy)`,
      String.raw`go\s+(?:test|build|vet)`,
      "make",
    ].join("|") +
    String.raw`)(?=\s|$)`,
);

function hidesExitCode(bare, expanded) {
  // `expanded` keeps double-quoted text, so `echo "${pipestatus[1]}"` counts
  if (/pipefail|pipestatus/i.test(expanded)) return false;
  // Drop redirections first, so the `&` in `2>&1` does not split a pipeline
  const flat = bare.replace(/\|&/g, "|").replace(/\d*>&\d*-?|&>>?|>\|/g, " ");
  return flat.split(/&&|\|\||[;&\n()]/).some((pipeline) => {
    const stages = pipeline.split("|");
    return (
      stages.length > 1 &&
      /^\s*(?:tail|head)(?=\s|$)/.test(stages.at(-1)) &&
      stages.slice(0, -1).some((stage) => CHECK_STAGE.test(stage))
    );
  });
}

function check(command, shell, tool) {
  const code = stripHeredocs(command);
  const bare = mask(code);
  const reasons = [];

  if (/(?:^|\/)zsh$/.test(shell)) {
    if (/\$\{?[#!]?PIPESTATUS\b/.test(mask(code, { keepDouble: true }))) {
      reasons.push(
        "zsh 沒有 PIPESTATUS（會靜默得到空值），改用 ${pipestatus[1]}（索引從 1 開始）。",
      );
    }
    const assign =
      /(?:^|[;&|({\n]|\b(?:then|do|else)\s|\b(?:local|export|typeset|declare|readonly)\s+(?:-\w+\s+)*)\s*status\+?=/;
    if (assign.test(bare)) {
      reasons.push("zsh 的 status 是唯讀變數，改用 rc=$?。");
    }
  }

  if (
    tool === "Bash" &&
    hidesExitCode(bare, mask(code, { keepDouble: true }))
  ) {
    reasons.push(
      "測試／build／lint 指令 pipe 到 tail/head 會丟失 exit code；改為導向檔案：cmd > 檔案 2>&1; rc=$?; tail 檔案。",
    );
  }

  const usesSession = bare
    .split(/[;&|\n()]/)
    .some(
      (seg) =>
        /^\s*(?:[A-Za-z_]\w*=\S*\s+)*(?:npx\s+(?:-\S+\s+)*)?agent-browser(?=\s)/.test(
          seg,
        ) && /\s--session(?=[\s=]|$)/.test(seg),
    );
  if (usesSession) {
    reasons.push(
      "不要傳 --session：session 已由 hook 透過 AGENT_BROWSER_SESSION 設定，另指定會略過清理。",
    );
  }

  return reasons;
}

function main() {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const command = input.tool_input?.command;
  if (typeof command !== "string" || command.includes(ALLOW_MARKER)) return;

  const reasons = check(command, process.env.SHELL ?? "", input.tool_name);
  if (reasons.length === 0) return;

  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason:
          `shell-guard：\n${reasons.join("\n")}\n` +
          `確認是誤判時，在指令中加上 ${ALLOW_MARKER} 註解後重試。`,
      },
    }),
  );
}

try {
  main();
} catch {
  // fail open
}
process.exit(0);
