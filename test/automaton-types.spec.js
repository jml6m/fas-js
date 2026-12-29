/** The compiler keeps the kinds of automaton apart, so the code in `src/` doesn't check the class. */
import { join, resolve } from "node:path";

import { assert } from "chai";
import ts from "typescript";

import { Automaton, DFA, NFA } from "../src/automata";

const root = resolve(import.meta.dirname, "..");
const { options } = ts.parseJsonConfigFileContent(ts.readConfigFile(join(root, "tsconfig.json"), ts.sys.readFile).config, ts.sys, root);

const NEEDS = `import type { Automaton, DFA, NFA } from "./automata";
import { subsetConstruction } from "./languages/NFAtoDFA";
declare const dfa: DFA;
declare const nfa: NFA;
declare const either: DFA | NFA;
declare function needsDFA(machine: DFA): void;
declare function needsNFA(machine: NFA): void;
declare function needsAutomaton(machine: Automaton): void;
const handWritten = {
  getStates: () => dfa.getStates(),
  getAlphabet: () => dfa.getAlphabet(),
  getTFunc: () => dfa.getTFunc(),
  getStartState: () => dfa.getStartState(),
  getAcceptStates: () => dfa.getAcceptStates(),
  getType: (): "DFA" => "DFA",
  generateDigraph: () => "",
};
`;

const ACCEPTED = ["needsDFA(dfa)", "needsNFA(nfa)", "needsAutomaton(dfa)", "needsAutomaton(nfa)", "needsAutomaton(either)", "subsetConstruction(nfa)"];
const REFUSED = [
  "needsNFA(dfa)",
  "needsDFA(nfa)",
  "needsNFA(either)",
  "needsDFA(either)",
  "needsAutomaton(handWritten)",
  "needsDFA(handWritten)",
  "subsetConstruction(dfa)",
  "subsetConstruction(null)",
];

/** The error codes for each call, compiled as a file of its own in `src/` that is never written. */
function errorsByCall(calls) {
  const sources = new Map(calls.map((call, index) => [join(root, "src", `call${index}.ts`), `${NEEDS}${call};\n`]));
  const host = ts.createCompilerHost(options);
  const { fileExists, readFile, getSourceFile } = host;
  host.fileExists = (name) => sources.has(name) || fileExists(name);
  host.readFile = (name) => sources.get(name) ?? readFile(name);
  host.getSourceFile = (name, ...rest) => (sources.has(name) ? ts.createSourceFile(name, sources.get(name), ...rest) : getSourceFile(name, ...rest));
  const program = ts.createProgram([...sources.keys()], { ...options, noEmit: true }, host);
  return new Map([...sources.keys()].map((name, index) => [calls[index], ts.getPreEmitDiagnostics(program, program.getSourceFile(name)).map(({ code }) => code)]));
}

describe("the types of the automata", function () {
  this.timeout(60_000);
  let errors;

  before(function () {
    errors = errorsByCall([...ACCEPTED, ...REFUSED]);
  });

  for (const call of ACCEPTED) {
    it(`accept ${call}`, function () {
      assert.deepEqual(errors.get(call), []);
    });
  }

  for (const call of REFUSED) {
    it(`refuse ${call}`, function () {
      // TS2345: the argument does not fit the parameter
      assert.deepEqual(errors.get(call), [2345]);
    });
  }

  it("put both kinds directly below the shared class", function () {
    assert.strictEqual(Object.getPrototypeOf(DFA), Automaton);
    assert.strictEqual(Object.getPrototypeOf(NFA), Automaton);
  });
});
