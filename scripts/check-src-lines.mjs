/**
 * CI gate: every executable line of src/ was run, or the line above it says why not.
 *
 * Reads the istanbul JSON c8 writes to coverage/coverage-final.json. A statement
 * whose source is only punctuation (a closing brace is the usual case) is a
 * TypeScript source-map artifact and is outside the rule. The excuse comment is
 * `// coverage:ignore-next-line — reason, see #NNN` on the previous line.
 */
import { readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __file = fileURLToPath(import.meta.url);
const __dir = dirname(__file);
const root = resolve(__dir, "..");

const IGNORE_MARKER = "coverage:ignore-next-line";
const IGNORE_LINE = /^\s*\/\/\s*coverage:ignore-next-line\s*(?:—|-)\s*(.*)$/;
const VALID_REASON = /^\S.*\S,\s*see\s+#\d+\s*$/;
const STRUCTURAL = /[{}();,\s]/g;

/**
 * Source text of one istanbul statement. Columns are 0-based and the end is exclusive.
 * @param {string[]} lines
 * @param {{ start: { line: number, column: number }, end: { line: number, column: number } }} location
 * @returns {string}
 */
export function statementSource(lines, location) {
  const { start, end } = location;
  if (start.line === end.line) {
    return (lines[start.line - 1] ?? "").slice(start.column, end.column);
  }
  const parts = [(lines[start.line - 1] ?? "").slice(start.column)];
  for (let line = start.line + 1; line < end.line; line += 1) {
    parts.push(lines[line - 1] ?? "");
  }
  parts.push((lines[end.line - 1] ?? "").slice(0, end.column));
  return parts.join("\n");
}

/**
 * True when the statement text still contains code after comments and punctuation are removed.
 * @param {string} text
 * @returns {boolean}
 */
export function hasExecutableCode(text) {
  const withoutComments = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  return withoutComments.replace(STRUCTURAL, "").length > 0;
}

/**
 * An ignore comment on this source line, or null when the line is not one.
 * `ok` is false when the marker is present and the reason or the issue number is missing.
 * @param {string} line
 * @returns {{ ok: boolean } | null}
 */
export function parseIgnore(line) {
  if (!line.includes(IGNORE_MARKER)) return null;
  const match = IGNORE_LINE.exec(line);
  if (!match) return { ok: false };
  return { ok: VALID_REASON.test(match[1].trim()) };
}

/**
 * Uncovered executable lines, and ignore comments that do not give a reason.
 * A valid ignore on the previous line excuses a line. Brace-only statements are omitted.
 * @param {{ statementMap?: Record<string, { start: { line: number, column: number }, end: { line: number, column: number } }>, s?: Record<string, number> }} fileCoverage
 * @param {string} source
 * @returns {{ gaps: number[], badIgnores: number[] }}
 */
export function findUncovered(fileCoverage, source) {
  const lines = source.split(/\r?\n/);
  const excused = new Set();
  const badIgnores = [];
  for (let index = 0; index < lines.length; index += 1) {
    const parsed = parseIgnore(lines[index]);
    if (parsed === null) continue;
    if (!parsed.ok) badIgnores.push(index + 1);
    else excused.add(index + 2);
  }

  const gaps = [];
  const seen = new Set();
  const statementMap = fileCoverage.statementMap ?? {};
  const counts = fileCoverage.s ?? {};
  for (const [id, count] of Object.entries(counts)) {
    if (count > 0) continue;
    const location = statementMap[id];
    if (!location) continue;
    const text = statementSource(lines, location);
    if (!hasExecutableCode(text)) continue;
    const line = location.start.line;
    if (excused.has(line) || seen.has(line)) continue;
    seen.add(line);
    gaps.push(line);
  }
  gaps.sort((left, right) => left - right);
  badIgnores.sort((left, right) => left - right);
  return { gaps, badIgnores };
}

function posixRelative(from, to) {
  return relative(from, to).split("\\").join("/");
}

export function runCheck({
  coveragePath = resolve(root, "coverage/coverage-final.json"),
  repoRoot = root,
  readFile = readFileSync,
  log = (msg) => console.log(msg),
  error = (msg) => console.error(msg),
  exit = (code) => process.exit(code),
} = {}) {
  let raw;
  try {
    raw = readFile(coveragePath, "utf8");
  } catch {
    error(`[check-src-lines] FAIL — missing ${posixRelative(repoRoot, coveragePath)} (run the tests under c8 first)`);
    exit(1);
    return;
  }

  const coverage = JSON.parse(raw);
  const files = Object.entries(coverage);
  if (files.length === 0) {
    error("[check-src-lines] FAIL — coverage report has no files");
    exit(1);
    return;
  }

  const gaps = [];
  const badIgnores = [];
  for (const [filePath, fileCoverage] of files) {
    const absolute = fileCoverage.path ?? filePath;
    let source;
    try {
      source = readFile(absolute, "utf8");
    } catch {
      error(`[check-src-lines] FAIL — cannot read ${posixRelative(repoRoot, absolute)}`);
      exit(1);
      return;
    }
    const found = findUncovered(fileCoverage, source);
    const rel = posixRelative(repoRoot, absolute);
    for (const line of found.gaps) gaps.push(`${rel}:${line}`);
    for (const line of found.badIgnores) badIgnores.push(`${rel}:${line}`);
  }

  if (gaps.length === 0 && badIgnores.length === 0) {
    log("[check-src-lines] OK — every executable line of src/ was run or has a reason");
    exit(0);
    return;
  }

  error("[check-src-lines] FAIL");
  for (const gap of gaps.sort()) error(`  uncovered ${gap}`);
  for (const item of badIgnores.sort()) error(`  ignore comment needs a reason and an issue: ${item}`);
  exit(1);
}

if (process.argv[1] && resolve(process.argv[1]) === __file) {
  runCheck();
}
