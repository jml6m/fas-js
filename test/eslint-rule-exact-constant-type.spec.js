/**
 * local/exact-constant-type: a constant keeps its exact, read-only type.
 */
import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";

import rule from "../eslint-rules/exact-constant-type.js";

const fault = (messageId, name) => ({ messageId, data: { name } });

const VALID = [
  // Plain values
  'export const MARKER = "qi";',
  "export const WIDTH = 10;",
  "export const NAME = /^[a-z]+$/;",
  'export const INDENT = " ".repeat(10);',
  "export const MARKER = `qi`;",
  'export const MARKER = "qi" as const;',
  'export const MARKER = "qi" satisfies string;',
  // Collections with their exact type
  'export const WORDS = ["node", "edge"] as const;',
  'export const Code = { FIRST: "E-001" } as const;',
  'export const Code = { FIRST: "E-001" } as const satisfies Record<string, string>;',
  'export const Code = Object.freeze({ FIRST: "E-001" });',
  'export const Code = Object.freeze({ FIRST: "E-001" } as const);',
  'export const Code = Object.freeze({ FIRST: "E-001" }) satisfies Record<string, string>;',
  'export const Code = Object.freeze({ FIRST: "E-001" } satisfies Record<string, string>);',
  'export const WORDS = Object.freeze(["node", "edge"]);',
  "export const Size = { SMALL: { WIDTH: 1 } } as const;",
  "export const Size = Object.freeze({ SMALL: { WIDTH: 1 } } as const);",
  "export const NONE = [] as const;",
  "export const frozen = Object.freeze(other);",
  "export const frozen = Object.freeze();",
  // Only Object.freeze is read as freezing
  "export const made = helper.freeze<string>(source);",
  "export const made = Object.assign<object, object>(first, second);",
  "export const made = Object.assign({ SMALL: { WIDTH: 1 } });",
  // A Set or Map, typed read-only
  'export const WORDS: ReadonlySet<string> = new Set(["node"]);',
  'export const NAMES: ReadonlyMap<string, number> = new Map([["a", 1]]);',
  'export const WORDS: ReadonlySet<string> = new Set(["node"]) satisfies Set<string>;',
  // Another type given with `as` or `<T>`: left to @typescript-eslint/consistent-type-assertions
  'export const Code = Object.freeze({ FIRST: "E-001" } as Record<string, string>);',
  'export const MARKER = "qi" as string;',
  'export const MARKER = <string>"qi";',
  // Not constants of this file
  "let state: number = 0;",
  "export declare const later: string;",
  "export type Code = string;",
  "export const made = helper();",
  "export const pattern = new RegExp(source);",
];

const INVALID = [
  // An annotation replaces the exact type
  ['export const Code: Readonly<Record<string, string>> = Object.freeze({ FIRST: "E-001" });', [fault("annotated", "Code")]],
  ['export const Code: Record<string, string> = { FIRST: "E-001" } as const;', [fault("annotated", "Code")]],
  ['export const MARKER: string = "qi";', [fault("annotated", "MARKER")]],
  ['export const WORDS: readonly string[] = ["node"] as const;', [fault("annotated", "WORDS")]],
  ['const Code: Record<string, string> = Object.freeze({ FIRST: "E-001" });', [fault("annotated", "Code")]],
  // Another type given as a type argument of Object.freeze, however freeze is written
  ['export const Code = Object.freeze<Record<string, string>>({ FIRST: "E-001" });', [fault("widened", "Code")]],
  ['export const Code = Object["freeze"]<Record<string, string>>({ FIRST: "E-001" });', [fault("widened", "Code")]],
  ['export const Size = Object["freeze"]({ SMALL: { WIDTH: 1 } });', [fault("shallow", "Size")]],
  // Can be changed
  ['export const WORDS = ["node", "edge"];', [fault("changeable", "WORDS")]],
  ['export const Code = { FIRST: "E-001" };', [fault("changeable", "Code")]],
  ["export const NONE = [];", [fault("changeable", "NONE")]],
  ['export const Code = { FIRST: "E-001" } satisfies Record<string, string>;', [fault("changeable", "Code")]],
  // Frozen at the top level only
  ["export const Size = Object.freeze({ SMALL: { WIDTH: 1 } });", [fault("shallow", "Size")]],
  ['export const Pairs = Object.freeze([["a", "b"]]);', [fault("shallow", "Pairs")]],
  // A Set or Map that can be changed
  ['export const WORDS = new Set(["node"]);', [fault("changeableSet", "WORDS")]],
  ['export const WORDS: Set<string> = new Set(["node"]);', [fault("changeableSet", "WORDS")]],
  ['export const NAMES = new Map([["a", 1]]);', [fault("changeableSet", "NAMES")]],
  ['export const NAMES: Map<string, number> = new Map([["a", 1]]);', [fault("changeableSet", "NAMES")]],
  // Two faults at once, and two names in one declaration
  ['export const Code: Record<string, string> = { FIRST: "E-001" };', [fault("annotated", "Code"), fault("changeable", "Code")]],
  ['export const A = ["a"], B: string = "b";', [fault("changeable", "A"), fault("annotated", "B")]],
];

const ruleTester = new RuleTester({ languageOptions: { parser: tseslint.parser } });

ruleTester.run("exact-constant-type", rule, {
  valid: VALID,
  invalid: INVALID.map(([code, errors]) => ({ code, errors })),
});
