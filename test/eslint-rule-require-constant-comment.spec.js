/**
 * local/require-constant-comment: every constant in the constants folder has a comment above it,
 * and one comment may cover an unbroken run.
 */
import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";

import rule from "../eslint-rules/require-constant-comment.js";

const missing = (name) => ({ messageId: "missing", data: { name } });
const lines = (...text) => text.join("\n");

const VALID = [
  lines("// The start marker", 'export const MARKER = "qi";'),
  lines("/* The start marker */", 'export const MARKER = "qi";'),
  lines("/*", " * The start marker", " */", 'export const MARKER = "qi";'),
  lines("// The start marker", 'const MARKER = "qi";'),
  // One comment for a run
  lines("// The two unquoted forms", "export const A = /a/;", "export const B = /b/;", "export const C = /c/;"),
  // A run of constants that each span several lines
  lines("// Codes", "export const A = Object.freeze({", '  X: "x",', "});", "export const B = 2;"),
  // A file header, then a commented constant
  lines("/*", " * About this file", " */", "", "// The start marker", 'export const MARKER = "qi";'),
  // Two runs, each with its comment
  lines("// First", "export const A = 1;", "", "// Second", "export const B = 2;"),
  // A comment above a derived value
  lines("// Ten spaces", 'export const INDENT = " ".repeat(10);'),
  // Not constants
  lines("let state = 0;", "function helper() {}", "export type Kind = string;", 'import { other } from "./other";'),
  "",
];

const INVALID = [
  ['export const MARKER = "qi";', ["MARKER"]],
  ['const MARKER = "qi";', ["MARKER"]],
  // A blank line between the comment and the constant
  [lines("// The start marker", "", 'export const MARKER = "qi";'), ["MARKER"]],
  // A comment with nothing in it
  [lines("//", 'export const MARKER = "qi";'), ["MARKER"]],
  [lines("/* */", 'export const MARKER = "qi";'), ["MARKER"]],
  // A comment after the value, on the same line
  ['export const MARKER = "qi"; // The start marker', ["MARKER"]],
  // A blank line ends the run
  [lines("// First", "export const A = 1;", "", "export const B = 2;"), ["B"]],
  [lines("// First", "export const A = 1;", "", "export const B = 2;", "export const C = 3;"), ["B", "C"]],
  // Another statement ends the run
  [lines("// First", "export const A = 1;", "let state = 0;", "export const B = 2;"), ["B"]],
  // The file header does not reach a constant below a blank line
  [lines("/*", " * About this file", " */", "", 'export const MARKER = "qi";'), ["MARKER"]],
  // A derived value needs one too
  ['export const INDENT = " ".repeat(10);', ["INDENT"]],
  // Each name of one declaration is reported
  ["export const A = 1, B = 2;", ["A", "B"]],
  // A missing comment does not hide the next one that is missing
  [lines("export const A = 1;", "export const B = 2;", "", "// Third", "export const C = 3;"), ["A", "B"]],
];

const ruleTester = new RuleTester({ languageOptions: { parser: tseslint.parser } });

ruleTester.run("require-constant-comment", rule, {
  valid: VALID,
  invalid: INVALID.map(([code, names]) => ({ code, errors: names.map(missing) })),
});
