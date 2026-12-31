/**
 * The types of the packed package, as a TypeScript project that installed it sees them.
 */
import { execSync } from "node:child_process";
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { assert } from "chai";
import ts from "typescript";

import { parseTarballNameFromPackOutput } from "../scripts/check-npm-pack.mjs";

const root = resolve(import.meta.dirname, "..");

// The marked lines have to be errors: without types, the imports are `any` and none is one
const CONSUMER = `import { createFSA, simulateFSA, stepOnceFSA } from "fas-js";
const moves = [{ from: "a", to: "a", input: "0" }];
const fsa = createFSA(["a"], ["0"], moves, "a", ["a"]);
stepOnceFSA("0", "a", fsa);
const STATES = ["a", "b"] as const;
const SYMBOLS: readonly string[] = ["0"];
const EDGES = [{ from: "a", to: "a,b", input: "0" }] as const;
const nfa = createFSA(STATES, SYMBOLS, EDGES, "a", STATES);
simulateFSA(SYMBOLS, nfa);
stepOnceFSA("0", STATES, nfa);
// @ts-expect-error a word is not a number
simulateFSA(1, fsa);
const lookalike = { getStates: () => fsa.getStates(), getAlphabet: () => fsa.getAlphabet(), getTFunc: () => fsa.getTFunc(),
  getStartState: () => fsa.getStartState(), getAcceptStates: () => fsa.getAcceptStates(), getType: () => "DFA", generateDigraph: () => "" };
// @ts-expect-error only createFSA makes an FSA
simulateFSA("0", lookalike);
const misspelled = [{ from: "a", too: "a", input: "0" }];
// @ts-expect-error a transition has no field "too"
createFSA(["a"], ["0"], misspelled, "a", ["a"]);
`;

// Every module mode for Node.js that TypeScript has
const NODE_MODES = Object.keys(ts.ModuleKind).filter((mode) => /^(CommonJS|Node)/.test(mode));
// The ones where `require` can load an ES module. Any other mode has to refuse it.
const SUPPORTS_REQUIRE = ["CommonJS", "Node20", "NodeNext"];

describe("types of the packed package (#599)", function () {
  this.timeout(60_000);
  let projects;

  before(function () {
    projects = mkdtempSync(join(tmpdir(), "fas-js-types-"));
    const tarball = parseTarballNameFromPackOutput(
      execSync(`npm pack --pack-destination "${projects}"`, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })
    );
    execSync(`tar -xzf "${tarball}"`, { cwd: projects });
    mkdirSync(join(projects, "node_modules"));
    renameSync(join(projects, "package"), join(projects, "node_modules", "fas-js"));
    for (const type of ["commonjs", "module"]) {
      mkdirSync(join(projects, type));
      writeFileSync(join(projects, type, "package.json"), JSON.stringify({ type }));
      writeFileSync(join(projects, type, "index.ts"), CONSUMER);
    }
  });

  after(function () {
    rmSync(projects, { recursive: true, force: true });
  });

  for (const type of ["commonjs", "module"]) {
    for (const module of NODE_MODES) {
      const refused = type === "commonjs" && !SUPPORTS_REQUIRE.includes(module);
      it(`${refused ? "are refused" : "compile"} in a ${type} project with module ${module}`, function () {
        const program = ts.createProgram([join(projects, type, "index.ts")], {
          module: ts.ModuleKind[module],
          target: ts.ScriptTarget.ES2022,
          strict: true,
          noEmit: true,
          types: [],
        });
        const messages = ts.getPreEmitDiagnostics(program).map((found) => `TS${found.code}: ${ts.flattenDiagnosticMessageText(found.messageText, "\n")}`);
        if (refused) assert.match(messages.join("\n"), /^TS1479: .*cannot be imported with 'require'/);
        else assert.deepEqual(messages, []);
      });
    }
  }
});
