/**
 * The project's ESLint configuration decides how code in src/ is written: the form of a function,
 * equality, the types an exported function states, and the typescript-eslint rule sets that read
 * the types. Each sample below is linted with the real configuration as if it were a file under
 * src/, and lists the rules that must report it. The samples are text, never files on disk.
 */
import { assert } from "chai";

import { DECLARATIONS_FILE, PUBLIC_FILE, SOURCE_FILE, sampleLinter } from "./helpers/lintSample.js";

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
const RESTRICTED_SYNTAX = "no-restricted-syntax";
const READONLY = "@typescript-eslint/prefer-readonly";
const TYPE_IMPORT = "@typescript-eslint/consistent-type-imports";
const TYPE_ASSERTION = "@typescript-eslint/consistent-type-assertions";
const NON_NULL = "@typescript-eslint/no-non-null-assertion";
const COMPILER_COMMENT = "@typescript-eslint/ban-ts-comment";
const REFERENCE = "@typescript-eslint/triple-slash-reference";
const RESTRICTED_GLOBAL = "no-restricted-globals";
const EXTRANEOUS_CLASS = "@typescript-eslint/no-extraneous-class";

const REPORTED = [
  // The form of a named function
  { name: "a named arrow function", code: "export const double = (n: number): number => n + n;\n", rules: [FUNCTION_FORM] },
  { name: "a named function expression", code: "export const double = function (n: number): number {\n  return n + n;\n};\n", rules: [FUNCTION_FORM] },
  {
    name: "a named arrow function inside a function",
    code: "export function quadruple(n: number): number {\n  const double = (m: number): number => m + m;\n  return double(double(n));\n}\n",
    rules: [FUNCTION_FORM],
  },
  // A class with its own state, or a function
  {
    name: "a class with only static methods",
    code: "export class Circle {\n  static area(r: number): number {\n    return r * r;\n  }\n}\n",
    rules: [EXTRANEOUS_CLASS],
  },
  {
    name: "a function that runs at once to return a class",
    code: "export const Circle = (() => {\n  class Circle {\n    r = 1;\n  }\n  return Circle;\n})();\n",
    rules: [RESTRICTED_SYNTAX],
  },
  {
    name: "a function that runs at once, exported in a statement of its own",
    code: "const area = (function () {\n  return Math.abs;\n})();\n\nexport { area };\n",
    rules: [RESTRICTED_SYNTAX],
  },
  // What src/ uses from the environment
  {
    name: "a global declared in the file that uses it",
    code: 'declare const process: { argv: string[] };\n\nexport function started(): string {\n  return process.argv.join(" ");\n}\n',
    rules: [RESTRICTED_SYNTAX],
  },
  {
    name: "a global declared for every file",
    code: "declare global {\n  const navigator: { userAgent: string };\n}\n\nexport function agent(): string {\n  return navigator.userAgent;\n}\n",
    rules: [RESTRICTED_SYNTAX],
  },
  { name: "types loaded with a reference comment", code: '/// <reference types="mocha" />\n\nexport {};\n', rules: [REFERENCE] },
  { name: "a newer language version loaded with a reference comment", code: '/// <reference lib="esnext" />\n\nexport {};\n', rules: [REFERENCE] },
  {
    name: "globalThis",
    code: 'export function found(): unknown {\n  return Reflect.get(globalThis, "process");\n}\n',
    rules: [RESTRICTED_GLOBAL],
  },
  { name: "eval", code: "export function run(code: string): unknown {\n  return eval(code);\n}\n", rules: [RESTRICTED_GLOBAL] },
  {
    name: "a function made from text",
    code: "export function make(code: string): unknown {\n  return Reflect.construct(Function, [code]);\n}\n",
    rules: [RESTRICTED_GLOBAL],
  },
  // What the import checks can see
  {
    name: "an import() of a computed path",
    code: "export function load(name: string): Promise<unknown> {\n  return import(name);\n}\n",
    rules: [RESTRICTED_SYNTAX],
  },
  { name: "an import() of a template", code: "export function load(): Promise<unknown> {\n  return import(`../components`);\n}\n", rules: [RESTRICTED_SYNTAX] },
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
  {
    name: "Array<T> for a simple element type",
    code: "export function first(list: Array<string>): string | undefined {\n  return list[0];\n}\n",
    rules: [ARRAY_TYPE],
  },
  {
    name: "T[] for an element type that is not simple",
    code: "export function first(list: (string | number)[]): string | number | undefined {\n  return list[0];\n}\n",
    rules: [ARRAY_TYPE],
  },
  // The rule sets that read the types
  {
    name: "an assertion to the type the value already has",
    code: "export function same(s: string): string {\n  return s as string;\n}\n",
    rules: [TYPE_ASSERTION, UNNECESSARY_ASSERTION],
  },
  {
    name: "an assertion to another type",
    code: "export function text(value: unknown): string {\n  return value as string;\n}\n",
    rules: [TYPE_ASSERTION],
  },
  {
    name: "a compiler error switched off with a comment, with a reason",
    code: 'export function length(): string {\n  // @ts-expect-error the compiler is wrong here\n  return "abc".length;\n}\n',
    rules: [COMPILER_COMMENT],
  },
  {
    name: "a field said to be assigned, with !",
    code: "export class Counter {\n  #count!: number;\n\n  next(): number {\n    this.#count += 1;\n    return this.#count;\n  }\n}\n",
    rules: [RESTRICTED_SYNTAX],
  },
  {
    name: "an assertion written with !",
    code: "export function last(list: string[]): string {\n  return list.pop()!;\n}\n",
    rules: [NON_NULL],
  },
  {
    name: "indexOf compared with -1",
    code: "export function has(list: string[], item: string): boolean {\n  return list.indexOf(item) !== -1;\n}\n",
    rules: [INCLUDES],
  },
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
  {
    name: "Array.isArray on a value that is always an array",
    code: "export function size(list: string[]): number {\n  if (!Array.isArray(list)) return 0;\n  return list.length;\n}\n",
    rules: [UNNECESSARY_CONDITION],
  },
  // The style rules that need no types
  {
    name: "type arguments on the annotation instead of the constructor",
    code: "export function fresh(): Set<string> {\n  const seen: Set<string> = new Set();\n  return seen;\n}\n",
    rules: [GENERIC_CONSTRUCTOR],
  },
  {
    name: "the type of a Set on both sides",
    code: "export function fresh(): Set<string> {\n  const seen: Set<string> = new Set<string>();\n  return seen;\n}\n",
    rules: [RESTRICTED_SYNTAX],
  },
  {
    name: "the type of a Map on both sides",
    code: "export function fresh(): Map<string, number> {\n  const seen: Map<string, number> = new Map<string, number>();\n  return seen;\n}\n",
    rules: [RESTRICTED_SYNTAX],
  },
  {
    name: "the type of a class field on both sides",
    code: "export class Registry {\n  names: Set<string> = new Set<string>();\n  sizes: Map<string, number> = new Map<string, number>();\n}\n",
    rules: [RESTRICTED_SYNTAX, RESTRICTED_SYNTAX],
  },
  {
    name: "a field with the private keyword",
    code: "export class Counter {\n  private readonly start = 1;\n\n  first(): number {\n    return this.start;\n  }\n}\n",
    rules: [RESTRICTED_SYNTAX],
  },
  {
    name: "a method with the private keyword",
    code: "export class Counter {\n  first(): number {\n    return this.start();\n  }\n\n  private start(): number {\n    return 1;\n  }\n}\n",
    rules: [RESTRICTED_SYNTAX],
  },
  {
    name: "a private field that only the constructor assigns, not marked readonly",
    code: "export class Counter {\n  #start: number;\n\n  constructor(start: number) {\n    this.#start = start;\n  }\n\n  start(): number {\n    return this.#start;\n  }\n}\n",
    rules: [READONLY],
  },
  {
    name: "a private field initialised where it is declared and never assigned again, not marked readonly",
    code: "export class Registry {\n  #names = new Set<string>();\n\n  has(name: string): boolean {\n    return this.#names.has(name);\n  }\n}\n",
    rules: [READONLY],
  },
  {
    name: "an import used only as a type, not marked",
    code: 'import { State } from "../components/State";\n\nexport function names(states: State[]): string[] {\n  return states.map((state) => state.name);\n}\n',
    rules: [TYPE_IMPORT],
  },
  {
    name: "a type marked inside the braces of an import",
    code: 'import { type State } from "../components/State";\n\nexport function names(states: State[]): string[] {\n  return states.map((state) => state.name);\n}\n',
    rules: [RESTRICTED_SYNTAX],
  },
  {
    name: "a type imported in the same statement as a value",
    code: 'import { type Alphabet, State } from "../components";\n\nexport function first(alphabet: Alphabet): State {\n  return new State(alphabet.sigma.join());\n}\n',
    rules: [RESTRICTED_SYNTAX],
  },
  {
    name: "a type marked inside the braces of an export",
    code: 'import type { State } from "../components/State";\n\nexport { type State };\n',
    rules: [RESTRICTED_SYNTAX],
  },
  { name: "an object type written as a type alias", code: "export type Pair = { left: string; right: string };\n", rules: [TYPE_DEFINITION] },
  {
    name: "a type annotation on a parameter with a literal default",
    code: "export function flag(on: boolean = false): boolean {\n  return on;\n}\n",
    rules: [INFERRABLE],
  },
];

const ALLOWED = [
  { name: "a class with only fields", code: "export class Point {\n  x: number;\n\n  constructor(x: number) {\n    this.x = x;\n  }\n}\n" },
  { name: "an abstract class", code: "export abstract class Shape {\n  abstract area(): number;\n}\n" },
  {
    name: "a static method that creates an instance",
    code: "export class Point {\n  x: number;\n\n  constructor(x: number) {\n    this.x = x;\n  }\n\n  static at(x: number): Point {\n    return new Point(x);\n  }\n}\n",
  },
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
    name: "Array.isArray that tells two types apart",
    code: "export function size(list: string | string[]): number {\n  return Array.isArray(list) ? list.length : 1;\n}\n",
  },
  {
    name: "a check on a value read by index, which may not be there",
    code: "export function first(list: string[]): string {\n  const [head] = list;\n  if (head === undefined) throw new RangeError();\n  return head;\n}\n",
  },
  {
    name: "a check on a value read by key, which may not be there",
    code: "export function countOf(counts: Record<string, number>, name: string): number {\n  const found = counts[name];\n  if (found === undefined) throw new RangeError();\n  return found;\n}\n",
  },
  {
    name: "the type of a Set or Map on the constructor only",
    code: "export class Registry {\n  names = new Set<string>();\n\n  sizes(): Map<string, number> {\n    const sizes = new Map<string, number>();\n    for (const name of this.names) sizes.set(name, name.length);\n    return sizes;\n  }\n}\n",
  },
  {
    name: "another type on the annotation than the one constructed",
    code: "export function fresh(): ReadonlySet<string> {\n  const seen: ReadonlySet<string> = new Set<string>();\n  return seen;\n}\n",
  },
  {
    name: "a readonly private field",
    code: "export class Counter {\n  readonly #start: number;\n\n  constructor(start: number) {\n    this.#start = start;\n  }\n\n  start(): number {\n    return this.#start;\n  }\n}\n",
  },
  {
    name: "a private field that a method assigns",
    code: "export class Counter {\n  #count: number;\n\n  constructor(start: number) {\n    this.#count = start;\n  }\n\n  next(): number {\n    this.#count += 1;\n    return this.#count;\n  }\n}\n",
  },
  {
    name: "a private method",
    code: "export class Counter {\n  first(): number {\n    return this.#start();\n  }\n\n  #start(): number {\n    return 1;\n  }\n}\n",
  },
  {
    name: "a private constructor, which has no # form",
    code: "export class Registry {\n  readonly names = new Set<string>();\n\n  private constructor() {\n    this.names.clear();\n  }\n\n  static create(): Registry {\n    return new Registry();\n  }\n}\n",
  },
  {
    name: "a type and a value from one module, each in its own statement",
    code: 'import { State } from "../components";\nimport type { Alphabet } from "../components";\n\nexport function first(alphabet: Alphabet): State {\n  return new State(alphabet.sigma.join());\n}\n',
  },
  {
    name: "a type exported in a statement of its own",
    code: 'import type { State } from "../components/State";\n\nexport type { State };\n',
  },
  { name: "an import() of a plain string", code: 'export function load(): Promise<unknown> {\n  return import("../components");\n}\n' },
  { name: "an object type written as an interface", code: "export interface Pair {\n  left: string;\n  right: string;\n}\n" },
];

// The same function, by how it takes its parameter
const PUBLIC_REPORTED = {
  "a parameter with the type for callers": "export function size(list: string[]): number {\n  return list.length;\n}\n",
  "a flag with a default value and no type": "export function flag(on = false): boolean {\n  return on;\n}\n",
  "a flag with a default value and the type for callers":
    "export function flag(on?: string | boolean): boolean;\nexport function flag(on: string | boolean = false): boolean {\n  return on === true;\n}\n",
  "a parameter taken apart": "export function first({ name }: { name: string }): string {\n  return name;\n}\n",
  "all parameters as one list": "export function size(...list: string[]): number {\n  return list.length;\n}\n",
  "a default export": "export default function size(list: string[]): number {\n  return list.length;\n}\n",
};
const PUBLIC_ALLOWED = {
  "`unknown` parameters below the signature for callers":
    "export function flag(name: string, on?: boolean): boolean;\nexport function flag(name: unknown, on: unknown = false): boolean {\n  return name === on;\n}\n",
  "the types it needs in a function that isn't exported":
    "function size(list: string[]): number {\n  return list.length;\n}\n\nexport function none(): number {\n  return size([]);\n}\n",
};

describe("ESLint: how code in src/ is written", function () {
  this.timeout(30000);

  let eslint;
  before(function () {
    eslint = sampleLinter();
  });

  const reportedRules = async (code, filePath = SOURCE_FILE) => {
    const [result] = await eslint.lintText(code, { filePath });
    return result.messages.map((message) => message.ruleId);
  };

  for (const { name, code, rules } of REPORTED) {
    it(`reports ${name}`, async function () {
      assert.deepEqual(await reportedRules(code), rules);
    });
  }

  it("reports a second .d.ts file, whatever is in it", async function () {
    assert.include(await reportedRules("interface Array<T> {\n  toSorted(): T[];\n}\n", DECLARATIONS_FILE), RESTRICTED_SYNTAX);
  });

  for (const [name, code] of Object.entries(PUBLIC_REPORTED)) {
    it(`reports ${name}, in a public function only`, async function () {
      assert.deepEqual(await reportedRules(code, PUBLIC_FILE), [RESTRICTED_SYNTAX]);
      assert.deepEqual(await reportedRules(code), []);
    });
  }

  for (const [name, code] of Object.entries(PUBLIC_ALLOWED)) {
    it(`allows ${name}, in src/public/`, async function () {
      assert.deepEqual(await reportedRules(code, PUBLIC_FILE), []);
    });
  }

  for (const { name, code } of ALLOWED) {
    it(`allows ${name}`, async function () {
      assert.deepEqual(await reportedRules(code), []);
    });
  }
});
