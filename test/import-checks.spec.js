/**
 * The dependency-cruiser configurations, against small projects written here: each forbidden import
 * has to fail and the allowed forms have to pass.
 */
import { assert } from "chai";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PACKAGE = join(ROOT, "node_modules/dependency-cruiser");
const CRUISER = join(PACKAGE, JSON.parse(readFileSync(join(PACKAGE, "package.json"), "utf8")).bin.depcruise);
// The test run's own loader and coverage settings don't belong in the command under test
const { NODE_OPTIONS, NODE_V8_COVERAGE, ...ENV } = process.env;
const TSCONFIG = JSON.stringify({ compilerOptions: { module: "ESNext", moduleResolution: "bundler" } });

/** Runs one configuration over a folder of a project made of these files. */
function cruise(config, folder, files) {
  const project = mkdtempSync(join(tmpdir(), "fas-js-imports-"));
  try {
    for (const [path, text] of Object.entries({ "tsconfig.json": TSCONFIG, ...files })) {
      mkdirSync(dirname(join(project, path)), { recursive: true });
      writeFileSync(join(project, path), text);
    }
    const run = spawnSync(process.execPath, [CRUISER, "--config", join(ROOT, config), folder], { cwd: project, env: ENV, encoding: "utf8" });
    return { failed: run.status !== 0, output: run.stdout + run.stderr };
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
}

function assertFails(result, rule) {
  assert.isTrue(result.failed, result.output);
  assert.include(result.output, rule);
}

describe("import checks", function () {
  this.timeout(20000);

  describe("src/", function () {
    const check = (files) => cruise(".dependency-cruiser.cjs", "src", files);

    it("passes when modules import each other's code one way", function () {
      const { failed, output } = check({ "src/a.ts": 'import { b } from "./b";\nexport const a = b;\n', "src/b.ts": "export const b = 1;\n" });
      assert.isFalse(failed, output);
    });

    it("fails on two modules that import each other", function () {
      const files = { "src/a.ts": 'import { b } from "./b";\nexport const a = () => b;\n', "src/b.ts": 'import { a } from "./a";\nexport const b = () => a;\n' };
      assertFails(check(files), "no-circular");
    });

    it("passes when one of the two imports only a type", function () {
      const files = {
        "src/a.ts": 'import { b } from "./b";\nexport type A = number;\nexport const a = b;\n',
        "src/b.ts": 'import type { A } from "./a";\nexport const b: A = 1;\n',
      };
      const { failed, output } = check(files);
      assert.isFalse(failed, output);
    });

    it("fails on a file that does not exist", function () {
      assertFails(check({ "src/a.ts": 'import { b } from "./missing";\nexport const a = b;\n' }), "not-to-unresolvable");
    });

    it("fails on a Node built-in", function () {
      assertFails(check({ "src/a.ts": 'import { readFileSync } from "node:fs";\nexport const a = readFileSync;\n' }), "src-imports-only-src");
    });

    it("fails on an installed package", function () {
      const files = {
        "src/a.ts": 'import { p } from "some-package";\nexport const a = p;\n',
        "node_modules/some-package/package.json": '{ "name": "some-package", "version": "1.0.0", "main": "index.js" }',
        "node_modules/some-package/index.js": "exports.p = 1;\n",
      };
      assertFails(check(files), "src-imports-only-src");
    });

    for (const [form, text] of [
      ["import type", 'import type { P } from "some-package";\nexport type A = P;\n'],
      ["export type", 'export type { P } from "some-package";\n'],
      ["import() in a type", 'export type A = import("some-package").P;\n'],
    ]) {
      it(`fails on a type from an installed package, taken with ${form}`, function () {
        const files = {
          "src/a.ts": text,
          "node_modules/some-package/package.json": '{ "name": "some-package", "version": "1.0.0", "main": "index.js", "types": "index.d.ts" }',
          "node_modules/some-package/index.js": "exports.p = 1;\n",
          "node_modules/some-package/index.d.ts": "export type P = number;\n",
        };
        assertFails(check(files), "src-imports-only-src");
      });
    }

    describe("the way in from outside", function () {
      const layers = {
        "src/modules.ts": 'export { run } from "./public/run";\n',
        "src/public/run.ts": 'import { inner } from "../engine/inner";\nexport const run = inner;\n',
        "src/engine/inner.ts": "export const inner = 1;\n",
      };

      it("passes when modules.ts exports a public function, and that one uses the code behind it", function () {
        const { failed, output } = check(layers);
        assert.isFalse(failed, output);
      });

      it("fails when other code in src/ uses a public function", function () {
        const files = { ...layers, "src/utils/l.ts": 'import { run } from "../public/run";\nexport const l = run;\n' };
        assertFails(check(files), "public-functions-are-for-callers");
      });

      it("fails when a public function uses another one", function () {
        const files = { ...layers, "src/public/step.ts": 'import { run } from "./run";\nexport const step = run;\n' };
        assertFails(check(files), "public-functions-are-for-callers");
      });

      it("passes when a public function uses the input checks, and fails when other code does", function () {
        const checks = { ...layers, "src/input/checks.ts": "export const isText = 1;\n" };
        const using = (folder) => ({ ...checks, [`src/${folder}/user.ts`]: 'import { isText } from "../input/checks";\nexport const user = isText;\n' });
        const { failed, output } = check(using("public"));
        assert.isFalse(failed, output);
        assertFails(check(using("engine")), "input-is-checked-once");
        assertFails(check({ ...checks, "src/modules.ts": 'export { isText } from "./input/checks";\n' }), "input-is-checked-once");
      });

      it("fails when other code in src/ goes through modules.ts", function () {
        const files = { ...layers, "src/utils/l.ts": 'import { run } from "../modules";\nexport const l = run;\n' };
        assertFails(check(files), "public-functions-are-for-callers");
      });

      it("fails when modules.ts exports code that is not in src/public/", function () {
        const files = { ...layers, "src/modules.ts": 'export { inner } from "./engine/inner";\n' };
        assertFails(check(files), "modules-exports-only-public");
      });
    });

    describe("names and numbers", function () {
      const layers = {
        "src/automata/machine.ts": 'import { numbers } from "./NumberedMachine";\nexport const machine = numbers;\n',
        "src/engine/run.ts": 'import { table } from "../core/table";\nexport const run = table;\n',
        "src/automata/NumberedMachine.ts": 'import { table } from "../core/table";\nexport const numbers = table;\n',
        "src/core/table.ts": 'import { at } from "./at";\nexport const table = at;\n',
        "src/core/at.ts": "export const at = 1;\n",
      };

      it("passes when the core imports only itself, and the code that runs machines uses it", function () {
        const { failed, output } = check(layers);
        assert.isFalse(failed, output);
      });

      it("fails when the core imports anything else, types included", function () {
        const files = {
          ...layers,
          "src/components/State.ts": "export interface State { name: string }\n",
          "src/core/at.ts": 'import type { State } from "../components/State";\nexport const at = (state: State) => state.name;\n',
        };
        assertFails(check(files), "core-knows-only-numbers");
      });

      for (const path of ["src/automata/machine.ts", "src/public/run.ts", "src/utils/Other.ts", "src/new-folder/new.ts"]) {
        it(`fails when ${path} uses the core directly`, function () {
          const files = { ...layers, [path]: 'import { table } from "../core/table";\nexport const direct = table;\n' };
          assertFails(check(files), "callers-get-names");
        });
      }
    });

    it("fails on a file of this repository outside src/", function () {
      assertFails(check({ "src/a.ts": 'import { t } from "../test/t";\nexport const a = t;\n', "test/t.ts": "export const t = 1;\n" }), "src-imports-only-src");
    });

    for (const [kind, name, files] of [
      ["a JavaScript file, with its types next to it", "./b.js", { "src/b.js": "export const b = 1;\n", "src/b.d.ts": "export declare const b: number;\n" }],
      ["a JSON file", "./b.json", { "src/b.json": '{ "b": 1 }\n' }],
      ["an .mts file", "./b.mjs", { "src/b.mts": "export const b = 1;\n" }],
    ]) {
      it(`fails on ${kind} in src/`, function () {
        assertFails(check({ "src/a.ts": `import * as b from "${name}";\nexport const a = b;\n`, ...files }), "src-imports-only-src");
      });
    }
  });

  describe("the published files", function () {
    const check = (files) => cruise(".dependency-cruiser.lib.cjs", "lib", files);

    it("pass when they import nothing", function () {
      const { failed, output } = check({
        "lib/index.js": "export const a = 1;\n",
        "lib/index.d.ts": "export declare const a: number;\n",
      });
      assert.isFalse(failed, output);
    });

    for (const [file, text] of [
      ["lib/index.js", 'import "node:fs";\n'],
      ["lib/bundle.js", 'var x = (() => { return require("node:fs"); })();\n'],
      ["lib/index.d.ts", 'import type { A } from "some-types";\nexport declare const a: A;\n'],
    ]) {
      it(`fail when ${file} imports something`, function () {
        assertFails(check({ [file]: text }), "published-files-import-nothing");
      });
    }
  });
});
