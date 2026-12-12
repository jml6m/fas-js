/**
 * The reader behind local/no-constant-value: which strings a constants file declares, and the text
 * that names the constants of each value across a folder.
 */
import { assert } from "chai";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import tseslint from "typescript-eslint";

import { declaredName, isLiteral, moduleScopeConst, stringValue, unwrap } from "../eslint-rules/ast.js";
import { constantValues, declaredStrings } from "../eslint-rules/constant-values.js";

const statements = (code) => tseslint.parser.parseForESLint(code).ast.body;
const valueOf = (code) => statements(`const x = ${code};`)[0].declarations[0].init;

describe("eslint-rules/ast", function () {
  describe("unwrap()", function () {
    for (const code of ['"a" as const', '<string>"a"', '"a" satisfies string', '"a"!', '("a" as string) as unknown as string', '"a"']) {
      it(`reads ${code} as the literal inside`, function () {
        assert.strictEqual(unwrap(valueOf(code)).type, "Literal");
      });
    }

    it("passes undefined and null through", function () {
      assert.isUndefined(unwrap(undefined));
      assert.isNull(unwrap(null));
    });
  });

  describe("isLiteral()", function () {
    for (const code of ['"a"', "1", "true", "null", "10n", "/a/", "`a`", "``"]) {
      it(`is true for ${code}`, function () {
        assert.isTrue(isLiteral(valueOf(code)));
      });
    }

    for (const code of ["`a${b}`", "-1", "name", "[]", "{}", "helper()", "undefined"]) {
      it(`is false for ${code}`, function () {
        assert.isFalse(isLiteral(valueOf(code)));
      });
    }

    it("is false for a missing node", function () {
      assert.isFalse(isLiteral(null));
      assert.isFalse(isLiteral(undefined));
    });
  });

  describe("stringValue()", function () {
    const CASES = [
      ['"a"', "a"],
      ["'a'", "a"],
      ["`a`", "a"],
      ['""', ""],
      ["``", ""],
      ['"\\u03b5"', "ε"],
      ['"a\\"b"', 'a"b'],
      ["`line\\nbreak`", "line\nbreak"],
    ];
    for (const [code, text] of CASES) {
      it(`reads ${code}`, function () {
        assert.strictEqual(stringValue(valueOf(code)), text);
      });
    }

    for (const code of ["1", "true", "null", "/a/", "`a${b}`", "name", '["a"]']) {
      it(`gives undefined for ${code}`, function () {
        assert.isUndefined(stringValue(valueOf(code)));
      });
    }

    it("gives undefined for a missing node", function () {
      assert.isUndefined(stringValue(null));
    });
  });

  describe("moduleScopeConst() and declaredName()", function () {
    it("finds a const with and without export", function () {
      assert.strictEqual(moduleScopeConst(statements("const a = 1;")[0]).kind, "const");
      assert.strictEqual(moduleScopeConst(statements("export const a = 1;")[0]).kind, "const");
    });

    for (const code of ["let a = 1;", "var a = 1;", "export let a = 1;", "function a() {}", "export default 1;", "export { a };", "type A = 1;", 'import a from "a";']) {
      it(`gives null for ${code}`, function () {
        assert.isNull(moduleScopeConst(statements(code)[0]));
      });
    }

    it("names an identifier, and says when there is none", function () {
      const named = statements("const a = 1;")[0].declarations[0];
      const list = statements("const [a] = b;")[0].declarations[0];
      const object = statements("const { a } = b;")[0].declarations[0];
      assert.strictEqual(declaredName(named), "a");
      assert.strictEqual(declaredName(list), "(destructured)");
      assert.strictEqual(declaredName(object), "(destructured)");
    });
  });
});

describe("eslint-rules/constant-values", function () {
  describe("declaredStrings()", function () {
    const CASES = [
      ["a string", 'export const A = "a";', [{ name: "A", value: "a" }]],
      ["a const without export", 'const A = "a";', [{ name: "A", value: "a" }]],
      ["the empty string", 'export const EMPTY = "";', [{ name: "EMPTY", value: "" }]],
      ["a template without values", "export const A = `a`;", [{ name: "A", value: "a" }]],
      ["an escape, as the text it stands for", 'export const E = "\\u03b5";', [{ name: "E", value: "ε" }]],
      ["a typed and asserted string", 'export const A: string = "a" as const;', [{ name: "A", value: "a" }]],
      [
        "each string of a set",
        'export const WORDS: ReadonlySet<string> = new Set(["node", "edge"]);',
        [
          { name: "WORDS", value: "node" },
          { name: "WORDS", value: "edge" },
        ],
      ],
      [
        "each value of a frozen object, not its keys",
        'export const CODES = Object.freeze({ FIRST: "E-001", SECOND: "E-002" });',
        [
          { name: "CODES", value: "E-001" },
          { name: "CODES", value: "E-002" },
        ],
      ],
      ["a quoted key as well as its value", 'export const T = { "k": "v" };', [{ name: "T", value: "k" }, { name: "T", value: "v" }]],
      ["strings at any depth", 'export const T = { a: [{ b: "deep" }] };', [{ name: "T", value: "deep" }]],
      ["both branches of a fallback", 'export const D = "a" || "b";', [{ name: "D", value: "a" }, { name: "D", value: "b" }]],
      ["an argument, but not the string a method is called on", 'export const P = " ".repeat(10) + "x".concat("y");', [{ name: "P", value: "y" }]],
      ["two names of one declaration", 'export const A = "a", B = "b";', [{ name: "A", value: "a" }, { name: "B", value: "b" }]],
      ["a repeated value, once per place", 'export const A = ["x", "x"];', [{ name: "A", value: "x" }, { name: "A", value: "x" }]],
      ["nothing for a number, a pattern or a boolean", "export const N = 10;\nexport const P = /a,b/;\nexport const B = true;", []],
      ["nothing for a template with values", "export const A = `a${b}c`;", []],
      ["nothing for let, a function, a type or an import", 'let a = "a";\nfunction f() { return "f"; }\ntype T = "t";\nimport x from "./x";', []],
      ["a string inside a function value, under the name of the function", 'export const f = () => { const inner = "in"; return inner; };', [{ name: "f", value: "in" }]],
      ["nothing for an empty file", "", []],
    ];

    for (const [name, code, expected] of CASES) {
      it(`gives ${name}`, function () {
        assert.deepEqual(declaredStrings(code), expected);
      });
    }
  });

  describe("constantValues()", function () {
    let root;

    before(function () {
      root = mkdtempSync(path.join(os.tmpdir(), "fas-constants-"));
      mkdirSync(path.join(root, "consts", "deep"), { recursive: true });
      mkdirSync(path.join(root, "empty"));
      writeFileSync(path.join(root, "consts", "b.ts"), '// B\nexport const SEP = ",";\nexport const MARK = "qi";\n');
      writeFileSync(path.join(root, "consts", "a.ts"), '// A\nexport const LABEL_SEP = ",";\nexport const WORDS = new Set(["node", "node"]);\n');
      writeFileSync(path.join(root, "consts", "deep", "c.ts"), '// C\nexport const THIRD_SEP = ",";\nexport const EMPTY = "";\n');
      writeFileSync(path.join(root, "consts", "notes.txt"), 'export const IGNORED = "ignored";\n');
      writeFileSync(path.join(root, "consts", "legacy.js"), 'export const IGNORED = "ignored";\n');
    });

    after(function () {
      rmSync(root, { recursive: true, force: true });
    });

    it("names the constant of each value, by file, subfolders included, and reads only .ts files", function () {
      assert.deepEqual(constantValues(root, "consts"), {
        ",": "LABEL_SEP (consts/a.ts), SEP (consts/b.ts) or THIRD_SEP (consts/deep/c.ts), whichever this is",
        node: "WORDS (consts/a.ts)",
        qi: "MARK (consts/b.ts)",
        "": "EMPTY (consts/deep/c.ts)",
      });
    });

    it("gives nothing for a folder without constants", function () {
      assert.deepEqual(constantValues(root, "empty"), {});
    });

    it("fails for a folder that does not exist", function () {
      assert.throws(() => constantValues(root, "missing"), /ENOENT/);
    });

    it("fails for a constants file that does not parse", function () {
      mkdirSync(path.join(root, "broken"));
      writeFileSync(path.join(root, "broken", "x.ts"), "export const = ;\n");
      assert.throws(() => constantValues(root, "broken"));
    });
  });
});
