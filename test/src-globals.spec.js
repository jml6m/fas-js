/**
 * src/ may use the globals of the JavaScript language and `console`. A global that only Node.js or
 * only a browser has does not compile, so the library keeps working in every environment. The
 * typecheck in `npm test` applies the same compiler options to the real files.
 */
import { assert } from "chai";

import { compilerOptions, compileSamples } from "./helpers/compileSamples.js";

// TypeScript's own numbers for the diagnostics expected below
const NO_SUCH_NAME = 2304;
const NO_SUCH_NAME_NEEDS_DOM = 2584;
const NO_SUCH_NAME_NEEDS_NODE = 2591;
const NO_SUCH_NAMESPACE = 2503;
const NO_SUCH_PROPERTY = 2339;
const NO_SUCH_GLOBAL_PROPERTY = 7017;

// name -> [source text, the diagnostics the compiler must give for it]
const REFUSED = {
  process: ["export const value = process.version;\n", [NO_SUCH_NAME_NEEDS_NODE]],
  Buffer: ['export const value = Buffer.from("a");\n', [NO_SUCH_NAME_NEEDS_NODE]],
  require: ['export const value = require("node:fs");\n', [NO_SUCH_NAME_NEEDS_NODE]],
  window: ["export const value = window.name;\n", [NO_SUCH_NAME]],
  document: ["export const value = document.title;\n", [NO_SUCH_NAME_NEEDS_DOM]],
  setTimeout: ["setTimeout(() => {}, 0);\nexport {};\n", [NO_SUCH_NAME]],
  URL: ['export const value = new URL("a:b");\n', [NO_SUCH_NAME]],
  processThroughGlobalThis: ["export const value = globalThis.process;\n", [NO_SUCH_GLOBAL_PROPERTY]],
  processInTypeof: ["export const value = typeof process;\n", [NO_SUCH_NAME_NEEDS_NODE]],
  aNodeType: ["export let value: NodeJS.Platform | undefined;\n", [NO_SUCH_NAMESPACE]],
  aBrowserType: ["export let value: HTMLElement | undefined;\n", [NO_SUCH_NAME]],
  anUndeclaredConsoleMethod: ["console.table([]);\nexport {};\n", [NO_SUCH_PROPERTY]],
};

const ALLOWED = {
  console: 'console.log("%o", 1);\nconsole.error("a");\nexport {};\n',
  languageGlobals:
    "export const values = [new Map([[1, new Set([2])]]), Object.freeze([1]), JSON.stringify(1), Reflect.ownKeys({}), Promise.resolve(1), Math.max(1, 2)];\n",
};

describe("The globals src/ may use", function () {
  let found;

  before(function () {
    this.timeout(120000);
    found = compileSamples({ ...Object.fromEntries(Object.entries(REFUSED).map(([name, [code]]) => [name, code])), ...ALLOWED });
  });

  for (const [name, [, diagnostics]] of Object.entries(REFUSED)) {
    it(`does not compile: ${name}`, function () {
      assert.deepEqual(found[name], diagnostics);
    });
  }

  for (const name of Object.keys(ALLOWED)) {
    it(`compiles: ${name}`, function () {
      assert.deepEqual(found[name], []);
    });
  }

  it("come from the language alone: no installed package adds its own", function () {
    assert.deepEqual(compilerOptions().types, []);
    assert.deepEqual(compilerOptions().lib, ["lib.es2020.d.ts"]);
  });
});
