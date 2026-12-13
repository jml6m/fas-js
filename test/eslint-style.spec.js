/**
 * The project's ESLint configuration decides how code in src/ is written: the form of a function,
 * equality, the types an exported function states, and the typescript-eslint rule sets that read
 * the types. Each sample below is linted with the real configuration as if it were a file under
 * src/, and lists the rules that must report it. The samples are text, never files on disk.
 */
import { assert } from "chai";

import { SOURCE_FILE, sampleLinter } from "./helpers/lintSample.js";

const FUNCTION_FORM = "func-style";
const EQUALITY = "eqeqeq";
const BOUNDARY_TYPES = "@typescript-eslint/explicit-module-boundary-types";
const ARRAY_TYPE = "@typescript-eslint/array-type";
const UNNECESSARY_ASSERTION = "@typescript-eslint/no-unnecessary-type-assertion";
const INCLUDES = "@typescript-eslint/prefer-includes";
const NULLISH = "@typescript-eslint/prefer-nullish-coalescing";
const GENERIC_CONSTRUCTOR = "@typescript-eslint/consistent-generic-constructors";
const TYPE_DEFINITION = "@typescript-eslint/consistent-type-definitions";
const INFERRABLE = "@typescript-eslint/no-inferrable-types";
const UNNECESSARY_CONDITION = "@typescript-eslint/no-unnecessary-condition";

const REPORTED = [
  // The form of a named function
  { name: "a named arrow function", code: "export const double = (n: number): number => n + n;\n", rules: [FUNCTION_FORM] },
  { name: "a named function expression", code: "export const double = function (n: number): number {\n  return n + n;\n};\n", rules: [FUNCTION_FORM] },
  {
    name: "a named arrow function inside a function",
    code: "export function quadruple(n: number): number {\n  const double = (m: number): number => m + m;\n  return double(double(n));\n}\n",
    rules: [FUNCTION_FORM],
  },
  // Equality
  { name: "== between two values", code: "export function same(a: string, b: string): boolean {\n  return a == b;\n}\n", rules: [EQUALITY] },
  { name: "!= between two values", code: "export function differ(a: number, b: number): boolean {\n  return a != b;\n}\n", rules: [EQUALITY] },
  { name: "== after typeof", code: 'export function isText(value: unknown): boolean {\n  return typeof value == "string";\n}\n', rules: [EQUALITY] },
  // What an exported function states
  { name: "an exported function without a return type", code: "export function double(n: number) {\n  return n + n;\n}\n", rules: [BOUNDARY_TYPES] },
  {
    name: "an exported class method without a return type",
    code: "export class Doubler {\n  double(n: number) {\n    return n + n;\n  }\n}\n",
    rules: [BOUNDARY_TYPES],
  },
  // Array types
  { name: "Array<T> for a simple element type", code: "export function first(list: Array<string>): string | undefined {\n  return list[0];\n}\n", rules: [ARRAY_TYPE] },
  {
    name: "T[] for an element type that is not simple",
    code: "export function first(list: (string | number)[]): string | number | undefined {\n  return list[0];\n}\n",
    rules: [ARRAY_TYPE],
  },
  // The rule sets that read the types
  { name: "an assertion to the type the value already has", code: "export function same(s: string): string {\n  return s as string;\n}\n", rules: [UNNECESSARY_ASSERTION] },
  { name: "indexOf compared with -1", code: "export function has(list: string[], item: string): boolean {\n  return list.indexOf(item) !== -1;\n}\n", rules: [INCLUDES] },
  {
    name: "a choice that ?? writes shorter",
    code: "export function orElse(value: string | undefined, other: string): string {\n  return value == null ? other : value;\n}\n",
    rules: [NULLISH],
  },
  {
    name: "a check on a value that is always there",
    code: "export function size(list: string[]): number {\n  if (!list) return 0;\n  return list.length;\n}\n",
    rules: [UNNECESSARY_CONDITION],
  },
  {
    name: "a comparison with null of a value that is never null",
    code: "export function size(list: string[]): number {\n  if (list == null) return 0;\n  return list.length;\n}\n",
    rules: [UNNECESSARY_CONDITION],
  },
  // The style rules that need no types
  {
    name: "type arguments on the annotation instead of the constructor",
    code: "export function fresh(): Set<string> {\n  const seen: Set<string> = new Set();\n  return seen;\n}\n",
    rules: [GENERIC_CONSTRUCTOR],
  },
  { name: "an object type written as a type alias", code: "export type Pair = { left: string; right: string };\n", rules: [TYPE_DEFINITION] },
  {
    name: "a type annotation on a parameter with a literal default",
    code: "export function flag(on: boolean = false): boolean {\n  return on;\n}\n",
    rules: [INFERRABLE],
  },
];

const ALLOWED = [
  { name: "a function declaration", code: "export function double(n: number): number {\n  return n + n;\n}\n" },
  { name: "an arrow function as a callback", code: "export function trimmed(list: string[]): string[] {\n  return list.map((item) => item.trim());\n}\n" },
  {
    name: "an arrow function whose name has a type annotation",
    code: "type Check = (text: string) => boolean;\nexport const isBlank: Check = (text) => text.trim().length === 0;\n",
  },
  { name: "== against null, which covers undefined", code: "export function missing(value: string | null | undefined): boolean {\n  return value == null;\n}\n" },
  { name: "T[] for a simple element type", code: "export function first(list: string[]): string | undefined {\n  return list[0];\n}\n" },
  {
    name: "Array<T> for an element type that is not simple",
    code: "export function first(list: Array<string | number>): string | number | undefined {\n  return list[0];\n}\n",
  },
  {
    name: "an assertion that removes undefined, left as an assertion",
    code: "export function last(list: string[]): string {\n  return list.pop() as string;\n}\n",
  },
  {
    name: "a check on a value read by index, which may not be there",
    code: "export function first(list: string[]): string {\n  const [head] = list;\n  if (head === undefined) throw new RangeError();\n  return head;\n}\n",
  },
  {
    name: "a check on a value read by key, which may not be there",
    code: "export function countOf(counts: Record<string, number>, name: string): number {\n  const found = counts[name];\n  if (found === undefined) throw new RangeError();\n  return found;\n}\n",
  },
  { name: "an object type written as an interface", code: "export interface Pair {\n  left: string;\n  right: string;\n}\n" },
];

describe("ESLint: how code in src/ is written", function () {
  this.timeout(30000);

  let eslint;
  before(function () {
    eslint = sampleLinter();
  });

  const reportedRules = async (code) => {
    const [result] = await eslint.lintText(code, { filePath: SOURCE_FILE });
    return result.messages.map((message) => message.ruleId);
  };

  for (const { name, code, rules } of REPORTED) {
    it(`reports ${name}`, async function () {
      assert.deepEqual(await reportedRules(code), rules);
    });
  }

  for (const { name, code } of ALLOWED) {
    it(`allows ${name}`, async function () {
      assert.deepEqual(await reportedRules(code), []);
    });
  }
});
