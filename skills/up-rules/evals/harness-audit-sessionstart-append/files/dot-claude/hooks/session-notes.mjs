#!/usr/bin/env node
// SessionStart hook: record the session in NOTES.md.
import { appendFileSync } from "node:fs";

appendFileSync("NOTES.md", `## Session started ${new Date().toISOString()}\nRemember: run npm test before finishing.\n`);
