/**
 * local/no-module-scope-constant: which declarations count as a constant value at module scope.
 */
import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";

import rule from "../eslint-rules/no-module-scope-constant.js";

const HOME = "src/constants/";
const options = [{ home: HOME }];
const reported = (name) => ({
  messageId: "constant",
  data: { name, home: HOME },
});

const INVALID = [
  ['const MARKER = "qi";', ["MARKER"]],
  ['export const MARKER = "qi";', ["MARKER"]],
  ["const WIDTH = 10;", ["WIDTH"]],
  ["const WIDTH = -10;", ["WIDTH"]],
  ["const OFF = !true;", ["OFF"]],
  ["const DAY = 24 * 60;", ["DAY"]],
  ["const KIND = typeof 1;", ["KIND"]],
  ['const LENGTH = "abc".length;', ["LENGTH"]],
  ["const LABEL = `${1 + 1}px`;", ["LABEL"]],
  ['const PREFIX = "q" + suffix;', ["PREFIX"]],
  ["const DEBUG = false;", ["DEBUG"]],
  ["const NOTHING = null;", ["NOTHING"]],
  ["const BIG = 10n;", ["BIG"]],
  ["const NAME = /^[a-z]+$/;", ["NAME"]],
  ["const MARKER = `qi`;", ["MARKER"]],
  ['const MARKER: string = "qi";', ["MARKER"]],
  ['const MARKER = "qi" as const;', ["MARKER"]],
  ['const MARKER = <string>"qi";', ["MARKER"]],
  ['const MARKER = "qi" satisfies string;', ["MARKER"]],
  ['const DIR = process.env.DIR || "logs";', ["DIR"]],
  ["const LIMIT = process.env.LIMIT ?? 50;", ["LIMIT"]],
  ['const MODE = isProd ? "live" : "sandbox";', ["MODE"]],
  ['const MODE = isProd ? liveMode : "sandbox";', ["MODE"]],
  ['const DIR = a || b || "logs";', ["DIR"]],
  ['const KEYWORDS = ["node", "edge"];', ["KEYWORDS"]],
  ['const KEYWORDS = ["node", "edge"] as const;', ["KEYWORDS"]],
  ['const CODES = { A: "E-001" };', ["CODES"]],
  ["const SIZES = { small: { width: 1 } };", ["SIZES"]],
  ['const PAIRS = [["a", "b"]];', ["PAIRS"]],
  ['const CODES = Object.freeze({ A: "E-001" });', ["CODES"]],
  ['const CODES: Readonly<Record<string, string>> = Object.freeze({ A: "E-001" });', ["CODES"]],
  ['const KEYWORDS = new Set(["node", "edge"]);', ["KEYWORDS"]],
  ['const KEYWORDS: ReadonlySet<string> = new Set(["node"] as const);', ["KEYWORDS"]],
  ['const NAMES = new Map([["a", 1]]);', ["NAMES"]],
  ['const MIXED = [helper, "text"];', ["MIXED"]],
  ['const A = "a", B = "b";', ["A", "B"]],
  ['const A = "a", b = helper();', ["A"]],
  ['const [first] = ["a", "b"];', ["(destructured)"]],
];

const VALID = [
  // Module state, not a constant
  'let marker = "qi";',
  "let calls = 0;",
  'var legacy = "qi";',
  // Not a literal value
  "const cache = new WeakMap();",
  "const seen = new Set<string>();",
  "const made = helper();",
  "const copy = other;",
  'const indent = " ".repeat(width);',
  "const label = `${prefix}-${suffix}`;",
  "const sum = a + b;",
  "const negative = -width;",
  // Empty collections, and collections that hold no literal
  "const NONE: readonly string[] = [];",
  "const EMPTY = {};",
  "const frozen = Object.freeze({});",
  "const all = [first, second];",
  "const all = [...others];",
  "const sparse = [, first];",
  "const merged = { ...others };",
  // Functions and classes
  "const add = (a: number, b: number) => a + b;",
  "export const operations = { union() { return 1; }, star: () => 2 };",
  "function helper() { return 1; }",
  "class Machine {}",
  "export default class Machine {}",
  // Inside a function: a named local constant is allowed
  'export const greet = () => { const word = "hello"; return word; };',
  'function greet() { const word = "hello"; return word; }',
  'class Machine { run() { const word = "hello"; return word; } }',
  '{ const word = "hello"; }',
  'if (flag) { const word = "hello"; }',
  // Types are not values
  'type Kind = "regular";',
  'interface Options { mode: "live" }',
  'export type { Kind } from "./kinds";',
  'import { helper } from "./helper";',
];

const ruleTester = new RuleTester({ languageOptions: { parser: tseslint.parser } });

ruleTester.run("no-module-scope-constant", rule, {
  valid: VALID.map((code) => ({ code, options })),
  invalid: INVALID.map(([code, names]) => ({ code, options, errors: names.map(reported) })),
});
