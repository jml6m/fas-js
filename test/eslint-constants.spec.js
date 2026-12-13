/**
 * The project's ESLint configuration keeps constant values in src/constants/. Each sample below is
 * linted with the real configuration as if it were a file under src/, and lists the rules that
 * must report it. The samples are text, never files on disk. What each rule accepts and refuses in
 * detail is in the eslint-rule-*.spec.js files.
 */
import { assert } from "chai";
import { ESLint } from "eslint";

const SOURCE_FILE = "src/utils/Sample.ts";
const CONSTANTS_FILE = "src/constants/sample.ts";

const MODULE_SCOPE = "local/no-module-scope-constant";
const NAMED_VALUE = "local/no-constant-value";
const COMMENT = "local/require-constant-comment";
const EXACT_TYPE = "local/exact-constant-type";
const NAMING = "@typescript-eslint/naming-convention";
const TYPE_ASSERTION = "@typescript-eslint/consistent-type-assertions";
const MAGIC_NUMBER = "@typescript-eslint/no-magic-numbers";
const RESTRICTED_SYNTAX = "no-restricted-syntax";

const SOURCE_SAMPLES = [
  { name: "a module-scope string constant", code: 'export const GREETING = "hello";\n', rules: [MODULE_SCOPE] },
  { name: "a module-scope pattern constant", code: "export const NAME = /^[a-z]+$/;\n", rules: [MODULE_SCOPE] },
  { name: "a module-scope number constant", code: "export const WIDTH = 10;\n", rules: [MODULE_SCOPE] },
  {
    name: "a module-scope frozen catalog",
    code: 'export const CODES = Object.freeze({ FIRST: "X-001" });\n',
    rules: [MODULE_SCOPE],
  },
  { name: "a module-scope set of words", code: 'export const WORDS = new Set(["alpha"]);\n', rules: [MODULE_SCOPE] },
  { name: "a magic number inside a function", code: 'export const indent = () => "-".repeat(10);\n', rules: [MAGIC_NUMBER] },
  { name: "the empty symbol written out", code: 'export const isEmpty = (s: string) => s === "";\n', rules: [NAMED_VALUE] },
  { name: "ε written out", code: 'export const show = (s: string) => s || "ε";\n', rules: [NAMED_VALUE] },
  { name: "a comma separator written out", code: 'export const parts = (s: string) => s.split(",");\n', rules: [NAMED_VALUE] },
  {
    name: "a comma separator inside a template",
    code: "export const pair = (a: string, b: string) => `${a},${b}`;\n",
    rules: [NAMED_VALUE],
  },
  { name: "an error code written out", code: 'export const fail = () => { throw new Error("E-001"); };\n', rules: [NAMED_VALUE] },
];

const ALLOWED_IN_SOURCE = [
  { name: "a named constant inside a function", code: 'export const greet = () => {\n  const word = "hello";\n  return word;\n};\n' },
  { name: "0, 1 and -1", code: "export const last = (w: string[]) => (w.length === 0 ? -1 : w.length - 1);\n" },
  { name: "a template with other text around its values", code: "export const edge = (a: string, b: string) => `${a} -> ${b};`;\n" },
  { name: "a module-scope constant that holds no literal", code: "export const seen = new Set<string>();\n" },
  { name: "a string that has no named constant", code: 'export const isText = (v: unknown) => typeof v === "string";\n' },
  { name: "a let at module scope", code: "export let calls = 0;\nexport const count = () => ++calls;\n" },
  { name: "a pattern inside a function", code: "export const clean = (s: string) => s.replace(/[,;]/g, s);\n" },
  { name: "an import from a constants file", code: 'import { EMPTY_SYMBOL } from "../constants/symbols";\nexport const empty = () => EMPTY_SYMBOL;\n' },
];

const CONSTANTS_SAMPLES = [
  { name: "a constant with a comment", code: '// What it is for\nexport const GREETING = "hello";\n', rules: [] },
  { name: "a number, a pattern and a calculated value", code: '// Sizes\nexport const WIDTH = 10;\nexport const NAME = /^[a-z]+$/;\nexport const INDENT = "-".repeat(12);\n', rules: [] },
  { name: "a frozen catalog and a read-only set of words", code: '// Codes\nexport const Code = Object.freeze({ FIRST: "X-001" });\n// Words\nexport const WORDS: ReadonlySet<string> = new Set(["alpha"]);\n', rules: [] },
  { name: "a list written as const", code: '// Words\nexport const WORDS = ["alpha", "beta"] as const;\n', rules: [] },
  { name: "a catalog with a type annotation", code: '// Codes\nexport const Code: Readonly<Record<string, string>> = Object.freeze({ FIRST: "X-001" });\n', rules: [EXACT_TYPE] },
  { name: "a list that can be changed", code: '// Words\nexport const WORDS = ["alpha", "beta"];\n', rules: [EXACT_TYPE] },
  { name: "a catalog given another type with as", code: '// Codes\nexport const Code = Object.freeze({ FIRST: "X-001" } as Record<string, string>);\n', rules: [TYPE_ASSERTION] },
  { name: "a catalog given another type with <T>", code: '// Codes\nexport const Code = Object.freeze(<Record<string, string>>{ FIRST: "X-001" });\n', rules: [TYPE_ASSERTION] },
  { name: "a value given another type with as", code: '// Greeting\nexport const GREETING = "hello" as string;\n', rules: [TYPE_ASSERTION] },
  { name: "an object given another type, which can also be changed", code: '// Codes\nexport const Code = { FIRST: "X-001" } as Record<string, string>;\n', rules: [TYPE_ASSERTION] },
  { name: "a type argument on Object.freeze", code: '// Codes\nexport const Code = Object.freeze<Record<string, string>>({ FIRST: "X-001" });\n', rules: [EXACT_TYPE] },
  { name: "a set that can be changed", code: '// Words\nexport const WORDS = new Set(["alpha"]);\n', rules: [EXACT_TYPE] },
  { name: "a value named in camelCase", code: '// Greeting\nexport const greeting = "hello";\n', rules: [NAMING] },
  { name: "a value named in snake_case", code: '// Greeting\nexport const the_greeting = "hello";\n', rules: [NAMING] },
  { name: "a value named in PascalCase", code: '// Greeting\nexport const Greeting = "hello";\n', rules: [RESTRICTED_SYNTAX] },
  { name: "a PascalCase name without export", code: '// Greeting\nconst Greeting = "hello";\nexport { Greeting as GREETING };\n', rules: [RESTRICTED_SYNTAX] },
  { name: "a list named in PascalCase", code: '// Words\nexport const Words = ["alpha"] as const;\n', rules: [RESTRICTED_SYNTAX] },
  { name: "a member of a catalog in camelCase", code: '// Codes\nexport const Code = Object.freeze({ first: "X-001" });\n', rules: [NAMING] },
  { name: "a catalog named in UPPER_CASE", code: '// Codes\nexport const CODES = Object.freeze({ FIRST: "X-001" });\n', rules: [] },
  { name: "a value another constants file already has", code: '// A fourth separator\nexport const FOURTH_SEPARATOR = ",";\n', rules: [] },
  { name: "a constant without a comment", code: 'export const GREETING = "hello";\n', rules: [COMMENT] },
  { name: "an import from another constants file", code: 'import { EMPTY_SYMBOL } from "./symbols";\n// Same thing\nexport const SAME = EMPTY_SYMBOL;\n', rules: [] },
  {
    name: "an import from the rest of src/",
    code: 'import { State } from "../components/State";\n// A state\nexport const FIRST = new State("a");\n',
    rules: [RESTRICTED_SYNTAX],
  },
  { name: "a type import from the rest of src/", code: 'import type { State } from "../components/State";\n// None\nexport const NONE = [] as const satisfies readonly State[];\n', rules: [] },
  { name: "an inline type import from the rest of src/", code: 'import { type State } from "../components/State";\n// None\nexport const NONE = [] as const satisfies readonly State[];\n', rules: [] },
  { name: "a type re-exported from the rest of src/", code: 'export type { State } from "../components/State";\n', rules: [] },
  { name: "a value imported next to a type", code: 'import { type State, helper } from "../components/State";\n// One\nexport const ONE = helper satisfies State;\n', rules: [RESTRICTED_SYNTAX] },
  { name: "a default import from the rest of src/", code: 'import State from "../components/State";\n// One\nexport const ONE = State;\n', rules: [RESTRICTED_SYNTAX] },
  { name: "a namespace import from the rest of src/", code: 'import * as components from "../components";\n// One\nexport const ONE = components;\n', rules: [RESTRICTED_SYNTAX] },
  { name: "an import run for its side effects", code: 'import "../components/State";\n', rules: [RESTRICTED_SYNTAX] },
  { name: "a value re-exported from the rest of src/", code: 'export { State } from "../components/State";\n', rules: [RESTRICTED_SYNTAX] },
  { name: "everything re-exported from the rest of src/", code: 'export * from "../components/State";\n', rules: [RESTRICTED_SYNTAX] },
  { name: "a value re-exported from another constants file", code: 'export { EMPTY_SYMBOL } from "./symbols";\nexport * from "./dot";\n', rules: [] },
  { name: "a space as a constant", code: '// Space\nexport const SPACE = " ";\n', rules: [RESTRICTED_SYNTAX] },
  { name: "a line break as a constant", code: '// Break\nexport const BREAK = "\\n";\n', rules: [RESTRICTED_SYNTAX] },
  { name: "0, 1 and -1 as constants", code: "// Numbers\nexport const ZERO = 0;\nexport const ONE = 1;\nexport const MINUS_ONE = -1;\n", rules: [RESTRICTED_SYNTAX, RESTRICTED_SYNTAX, RESTRICTED_SYNTAX] },
  { name: "the empty string as a constant: here it is the ε symbol", code: '// Another empty thing\nexport const NO_NAME = "";\n', rules: [] },
  { name: "a neutral value inside a collection or a calculation", code: '// Sizes\nexport const SIZES = [0, 1, 2] as const;\n// Ten spaces\nexport const INDENT = " ".repeat(10);\n// The symbol 0\nexport const ZERO_SYMBOL = "0";\n', rules: [] },
  { name: "a function", code: "// Adds\nexport function add(a: number, b: number) { return a + b; }\n", rules: [RESTRICTED_SYNTAX] },
  { name: "an arrow function", code: "// Adds\nexport const ADD = (a: number, b: number) => a + b;\n", rules: [RESTRICTED_SYNTAX] },
  { name: "a method inside a constant", code: "// Operations\nexport const Operation = Object.freeze({ DOUBLE(n: number) { return n + n; } });\n", rules: [RESTRICTED_SYNTAX] },
  { name: "a class", code: "// A thing\nexport class Thing {}\n", rules: [RESTRICTED_SYNTAX] },
  { name: "an import of a package", code: 'import path from "node:path";\n// Separator\nexport const SEP = path.sep;\n', rules: [RESTRICTED_SYNTAX] },
];

describe("ESLint: constant values live in src/constants/", function () {
  this.timeout(30000);

  let eslint;
  before(function () {
    eslint = new ESLint();
  });

  const reportedRules = async (code, filePath) => {
    const [result] = await eslint.lintText(code, { filePath });
    return result.messages.map((message) => message.ruleId);
  };

  describe("in a source file", function () {
    for (const { name, code, rules } of SOURCE_SAMPLES) {
      it(`reports ${name}`, async function () {
        assert.deepEqual(await reportedRules(code, SOURCE_FILE), rules);
      });
    }

    for (const { name, code } of ALLOWED_IN_SOURCE) {
      it(`allows ${name}`, async function () {
        assert.deepEqual(await reportedRules(code, SOURCE_FILE), []);
      });
    }
  });

  describe("in a constants file", function () {
    for (const { name, code, rules } of CONSTANTS_SAMPLES) {
      it(`${rules.length === 0 ? "allows" : "reports"} ${name}`, async function () {
        assert.deepEqual(await reportedRules(code, CONSTANTS_FILE), rules);
      });
    }
  });

  it("does not let an eslint-disable comment switch a rule off", async function () {
    const code = '// eslint-disable-next-line local/no-constant-value\nexport const parts = (s: string) => s.split(",");\n';
    const [result] = await eslint.lintText(code, { filePath: SOURCE_FILE });
    assert.deepEqual(
      result.messages.map((message) => [message.line, message.ruleId]),
      [
        [1, null],
        [2, NAMED_VALUE],
      ]
    );
    assert.include(result.messages[0].message, "noInlineConfig");
  });

  it("names the constant to use, and every constant when one value has several purposes", async function () {
    const messageFor = async (code) => (await eslint.lintText(code, { filePath: SOURCE_FILE }))[0].messages.map((message) => message.message);

    assert.deepEqual(await messageFor('export const isEmpty = (s: string) => s === "";\n'), [
      '"" has a named constant: use EMPTY_SYMBOL (src/constants/symbols.ts). If this is another thing that happens to have the same value, give it its own constant there.',
    ]);
    assert.deepEqual(await messageFor('export const parts = (s: string) => s.split(",");\n'), [
      '"," has a named constant: use DOT_LABEL_SEPARATOR (src/constants/dot.ts), DESTINATION_SEPARATOR (src/constants/symbols.ts) or SUBSET_STATE_SEPARATOR (src/constants/symbols.ts), whichever this is. If this is another thing that happens to have the same value, give it its own constant there.',
    ]);
    assert.deepEqual(await messageFor('export const GREETING = "hello";\n'), [
      "'GREETING' is a constant value. Declare it in src/constants/ with a comment saying what it is for, and import it here.",
    ]);
  });

  it("finds nothing to report in src/ as it is, warnings included", async function () {
    const results = await eslint.lintFiles(["src"]);
    const findings = results.flatMap((result) => result.messages.map((message) => `${result.filePath}:${message.line} ${message.ruleId}`));
    assert.deepEqual(findings, []);
  });

  it("runs the lint script so that a warning fails it", async function () {
    const { default: pkg } = await import("../package.json", { with: { type: "json" } });
    assert.strictEqual(pkg.scripts.lint, "eslint src --max-warnings 0");
  });
});
