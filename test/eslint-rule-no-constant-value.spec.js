/**
 * local/no-constant-value: a string that has a named constant is not written out again.
 */
import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";

import rule from "../eslint-rules/no-constant-value.js";

const options = [{ values: { "": "EMPTY", ",": "SEPARATOR or LABEL_SEPARATOR, whichever this is", qi: "MARKER", "a\"b\\c": "QUOTED", ε: "EPSILON" } }];
const named = (text, constant) => ({ messageId: "named", data: { text: JSON.stringify(text), constant } });

const COMMA = named(",", "SEPARATOR or LABEL_SEPARATOR, whichever this is");
const EMPTY = named("", "EMPTY");
const MARKER = named("qi", "MARKER");

const INVALID = [
  ['const parts = text.split(",");', [COMMA]],
  ["const parts = text.split(',');", [COMMA]],
  ["const parts = text.split(`,`);", [COMMA]],
  ["const pair = `${a},${b}`;", [COMMA]],
  ["const list = `${a},${b},${c}`;", [COMMA, COMMA]],
  ["const tail = `${a},`;", [COMMA]],
  ["const head = `,${a}`;", [COMMA]],
  ['const isEmpty = text === "";', [EMPTY]],
  ["const isEmpty = text === ``;", [EMPTY]],
  ['const marker = "qi";', [MARKER]],
  ['function start(name = "qi") { return name; }', [MARKER]],
  ['const names = ["qi", "other"];', [MARKER]],
  ['const table = { qi: "qi" };', [MARKER]],
  ['const table = { "qi": 1 };', [MARKER]],
  ['switch (name) { case "qi": break; }', [MARKER]],
  ['const both = "qi" + ",";', [MARKER, COMMA]],
  ['const text = "a\\"b\\\\c";', [named('a"b\\c', "QUOTED")]],
  ['const shown = symbol || "ε";', [named("ε", "EPSILON")]],
  ['const shown = symbol || "\\u03b5";', [named("ε", "EPSILON")]],
  ['class Machine { marker = "qi"; }', [MARKER]],
  ['enum Name { Start = "qi" }', [MARKER]],
];

const VALID = [
  // Other strings
  'const text = "hello";',
  'const list = "a,b";',
  'const spaced = ", ";',
  "const pair = `${a}, ${b}`;",
  'const upper = "QI";',
  // The empty parts of a template that nobody wrote
  "const pair = `${a}${b}`;",
  "const same = `${a}`;",
  // Not strings
  "const count = 0;",
  "const pattern = /,/;",
  "const flag = true;",
  // Module paths
  'import { helper } from "qi";',
  'export { helper } from "qi";',
  'export * from "qi";',
  'const loaded = import("qi");',
  'type Loaded = import("qi").Thing;',
  'import helper = require("qi");',
  // Literal types
  'type Marker = "qi";',
  'let marker: "qi" | "other";',
  "type Empty = ``;",
  // Identifiers and comments that spell the value
  "const qi = 1; // qi , ε",
];

const ruleTester = new RuleTester({ languageOptions: { parser: tseslint.parser } });

ruleTester.run("no-constant-value", rule, {
  valid: [...VALID.map((code) => ({ code, options })), { code: 'const marker = "qi";', options: [{ values: {} }] }],
  invalid: INVALID.map(([code, errors]) => ({ code, options, errors })),
});
