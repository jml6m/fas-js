/**
 * Build artifact fidelity — exercises published lib/ outputs, not src/ via tsx.
 * Closes #235.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runInNewContext } from "node:vm";

import { assert } from "chai";

import { assertPublicApiSurface, PUBLIC_API_EXPORTS } from "./helpers/publicApiContract.js";

const __dir = import.meta.dirname ?? dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, "..");
const require = createRequire(import.meta.url);

const STATES = ["q1", "q2"];
const ALPHABET = "01";
const TRANSITIONS = [
  { from: "q1", to: "q2", input: "1" },
  { from: "q2", to: "q1", input: "0" },
  { from: "q2", to: "q2", input: "1" },
  { from: "q1", to: "q1", input: "0" },
];
const START = "q1";
const ACCEPTS = ["q2"];

function exercisePublicApi(api) {
  const fsa = api.createFSA(STATES, ALPHABET, TRANSITIONS, START, ACCEPTS);

  assert.equal(fsa.getType(), "DFA");
  assert.isTrue(api.simulateFSA("1", fsa));
  assert.isFalse(api.simulateFSA("0", fsa));
  assert.equal(api.simulateFSA("1", fsa, false, true), "q2");
  assert.equal(api.stepOnceFSA("1", START, fsa), "q2");

  const dot = fsa.generateDigraph();
  assert.isString(dot);
  assert.include(dot, "digraph");
}

describe("lib artifacts (#235)", function () {
  it("lib/index.d.ts declares only the public API", function () {
    const dts = readFileSync(resolve(root, "lib/index.d.ts"), "utf8");
    assert.match(dts, /export\s*\{\s*createFSA\s*,\s*simulateFSA\s*,\s*stepOnceFSA\s*\}\s*;/);
    assert.notInclude(dts, "RegularLanguage");
    assert.notInclude(dts, "subsetConstruction");
  });

  it("ESM entry (lib/index.js) matches public API contract", async function () {
    const mod = await import(pathToFileURL(resolve(root, "lib/index.js")).href);
    assertPublicApiSurface(mod, "lib/index.js");
    assert.deepEqual(Object.keys(mod).sort(), PUBLIC_API_EXPORTS);
    exercisePublicApi(mod);
  });

  it("CJS entry (lib/index.cjs) matches public API contract", function () {
    const mod = require(resolve(root, "lib/index.cjs"));
    assertPublicApiSurface(mod, "lib/index.cjs");
    assert.deepEqual(Object.keys(mod).sort(), PUBLIC_API_EXPORTS);
    exercisePublicApi(mod);
  });

  it("is loaded once, without a warning, by a program that uses both import and require", function () {
    // A package can import itself by name, through the same exports a caller gets
    const program = `import { createRequire } from "node:module";
      import * as imported from "fas-js";
      const required = createRequire(import.meta.url)("fas-js");
      console.log(["createFSA", "simulateFSA", "stepOnceFSA"].every((name) => typeof imported[name] === "function" && imported[name] === required[name]));`;
    // The test run's own loader doesn't belong in the program
    const env = { ...process.env, NODE_OPTIONS: "" };
    const { stdout, stderr } = spawnSync(process.execPath, ["--input-type=module", "--eval", program], { cwd: root, env, encoding: "utf8" });
    assert.deepEqual({ stdout: stdout.trim(), stderr }, { stdout: "true", stderr: "" });
  });

  it("IIFE bundle (lib/bundle.js) exposes fasJs global", function () {
    const code = readFileSync(resolve(root, "lib/bundle.js"), "utf8");
    const sandbox = { fasJs: undefined, console };
    runInNewContext(code, sandbox, { filename: "lib/bundle.js" });

    assert.isObject(sandbox.fasJs);
    assertPublicApiSurface(sandbox.fasJs, "lib/bundle.js fasJs");
    exercisePublicApi(sandbox.fasJs);
  });
});
