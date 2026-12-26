#!/usr/bin/env node
// Start an up-design run.
//   1. Create ./up-design/ and ./up-design/reports/ if missing
//   2. Make sure ./up-design/ is not ignored by git (it must be versioned)
//   3. Decide scope (same logic as scope.mjs)
//   4. Create this run's report from assets/report-template.md
//
// Usage:
//   node start_run.mjs [--full|full] [--m|m]
//
// Prints JSON: everything scope.mjs prints, plus report_path, created_state_dir,
// gitignore (what was done about .gitignore), has_inventory and atmosphere
// (from up-design/system.json; null when none).

import { appendFileSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { SKILL_DIR, STATE_DIR, git, hasFlag, nowParts, printJson, toPosix } from "./_common.mjs";
import { computeScope } from "./scope.mjs";

const EXACT_PATTERNS = new Set([
  "up-design", "up-design/", "/up-design", "/up-design/",
  "up-design/**", "/up-design/**", "up-design/*", "/up-design/*",
]);
const NEGATIONS = ["!/up-design/", "!/up-design/**"];
const PROBES = [`${STATE_DIR}/last-run.json`, `${STATE_DIR}/perf-baseline.md`, `${STATE_DIR}/reports/probe.md`];

/** Rules that ignore a probe path, as {source, line, pattern}. Uses -z so Windows drive letters parse safely. */
function ignoredBy(root) {
  const out = git(["check-ignore", "-v", "-z", "--stdin", "--no-index"], root, PROBES.join("\0") + "\0");
  if (!out) return [];
  const fields = out.split("\0");
  const hits = [];
  for (let i = 0; i + 3 < fields.length; i += 4) {
    const [source, line, pattern] = fields.slice(i, i + 3);
    if (!source || pattern.startsWith("!")) continue; // negation matched => not ignored
    if (!hits.some((h) => h.source === source && h.line === line)) hits.push({ source, line, pattern });
  }
  return hits;
}

function describe(hits) {
  return hits.map((h) => `${h.source}:${h.line} ${h.pattern}`).join(", ");
}

// ~/.claude is a config repo that ignores up-design/ on purpose: leave its .gitignore alone.
function isUserConfigDir(root) {
  try {
    const home = path.join(os.homedir(), ".claude");
    return path.relative(realpathSync.native(home), realpathSync.native(root)) === "";
  } catch {
    return false; // no ~/.claude on this machine
  }
}

function fixGitignore(root) {
  if (isUserConfigDir(root)) return { status: "skipped", actions: [], warnings: [] };
  const report = { status: "ok", actions: [], warnings: [] };
  const gitignore = path.join(root, ".gitignore");
  const isRootGitignore = (src) => path.resolve(root, src) === path.resolve(gitignore);

  for (let attempt = 0; attempt < 3; attempt++) {
    const hits = ignoredBy(root);
    if (!hits.length) return report;

    const removable = hits.filter((h) => isRootGitignore(h.source) && EXACT_PATTERNS.has(h.pattern.trim()));
    if (removable.length) {
      // Split keeping each line's own ending, so CRLF files stay CRLF.
      const lines = readFileSync(gitignore, "utf8").split(/(?<=\n)/);
      const drop = new Set(removable.map((h) => Number(h.line)));
      writeFileSync(gitignore, lines.filter((_, i) => !drop.has(i + 1)).join(""), "utf8");
      report.actions.push(`從 .gitignore 移除：${[...new Set(removable.map((h) => h.pattern))].join(", ")}`);
      continue;
    }

    const existing = existsSync(gitignore) ? readFileSync(gitignore, "utf8") : "";
    const existingLines = existing.split(/\r?\n/).map((l) => l.trim());
    if (NEGATIONS.every((n) => existingLines.includes(n))) break;
    const eol = existing.includes("\r\n") ? "\r\n" : "\n";
    const prefix = existing && !existing.endsWith("\n") ? eol : "";
    appendFileSync(
      gitignore,
      `${prefix}${eol}# up-design 狀態目錄需納入版控${eol}${NEGATIONS.join(eol)}${eol}`,
      "utf8",
    );
    report.actions.push(`被較廣的規則忽略（${describe(hits)}），已在 .gitignore 加入 ${NEGATIONS.join(" ")}`);
  }

  const hits = ignoredBy(root);
  if (hits.length) {
    report.status = "still_ignored";
    report.warnings.push(`up-design/ 仍被忽略（${describe(hits)}），需手動處理並記入報告`);
  }
  return report;
}

function createReport(root, scope) {
  const t = nowParts();
  const dir = path.join(root, STATE_DIR, "reports");
  let file = path.join(dir, `${t.fileStamp}.md`);
  for (let n = 2; existsSync(file); n++) file = path.join(dir, `${t.fileStamp}-${n}.md`);

  const template = readFileSync(path.join(SKILL_DIR, "assets", "report-template.md"), "utf8");
  const content = template
    .replaceAll("{{DATETIME}}", t.display)
    .replaceAll("{{MODE}}", scope.mode)
    .replaceAll("{{FILE_COUNT}}", String(scope.file_count))
    .replaceAll("{{MOBILE}}", scope.mobile ? "是（m）" : "否")
    .replaceAll("{{SONNER}}", scope.uses_sonner ? "有使用" : "未使用")
    .replaceAll("{{AI}}", scope.uses_ai ? "有使用" : "未使用");
  writeFileSync(file, content, "utf8");
  return toPosix(path.relative(root, file));
}

const scope = computeScope({ full: hasFlag("--full", "full"), mobile: hasFlag("--m", "m") });
const root = scope.project_root;
const stateDir = path.join(root, STATE_DIR);
const created = !existsSync(stateDir);
mkdirSync(path.join(stateDir, "reports"), { recursive: true });

const gitignore = scope.is_git ? fixGitignore(root) : { status: "not_git", actions: [], warnings: [] };
const reportPath = createReport(root, scope);

// Inventory state: system.json is written by inventory.mjs, never here.
let system = null;
try {
  system = JSON.parse(readFileSync(path.join(stateDir, "system.json"), "utf8"));
} catch {
  // missing or unreadable: treated as "no inventory"
}

// Waivers: findings the user judged false or intentional (up-design/waivers.json). Read-only here; never created.
const WAIVER_LIMIT = 5;
let waivers = { count: 0, invalid: 0, over_limit: false };
try {
  const list = JSON.parse(readFileSync(path.join(stateDir, "waivers.json"), "utf8"));
  if (Array.isArray(list)) {
    const ok = (w) => w && typeof w.check === "string" && typeof w.target === "string" && typeof w.reason === "string" && w.reason.trim().length >= 12;
    const valid = list.filter(ok).length;
    waivers = { count: valid, invalid: list.length - valid, over_limit: valid > WAIVER_LIMIT };
  } else {
    waivers.invalid = 1;
  }
} catch (err) {
  if (err.code !== "ENOENT") waivers.invalid = 1; // unreadable or not JSON
}

printJson({
  ...scope,
  waivers,
  created_state_dir: created,
  gitignore,
  has_inventory: Boolean(system?.inventory),
  atmosphere: system?.atmosphere ?? null,
  report_path: reportPath,
});
