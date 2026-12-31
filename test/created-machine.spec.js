/**
 * Everything a caller can reach on a machine from createFSA(). The README describes it, and these lists
 * are the whole of it: a new method, field or static member fails here until it is meant to be public.
 */
import { assert } from "chai";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { createFSA } from "../src/modules";
import { reachableNames } from "./helpers/reachableNames";

const METHODS = ["generateDigraph", "getAcceptStates", "getAlphabet", "getStartState", "getStates", "getTFunc", "getType"];
// What JavaScript gives every method
const OF_A_METHOD = ["length", "name"];
const PARTS = {
  "a state": { of: (machine) => machine.getStartState(), fields: ["name"] },
  "the alphabet": { of: (machine) => machine.getAlphabet(), fields: ["sigma", "sigma.0", "sigma.1", "sigma.length"] },
  "a transition": { of: (machine) => [...machine.getTFunc()][0], fields: ["dest", "dest.name", "input", "origin", "origin.name"] },
};

const MACHINES = {
  DFA: createFSA(
    ["p", "q"],
    ["a", "b"],
    ["a", "b"].flatMap((input) => [
      { from: "p", to: "q", input },
      { from: "q", to: "p", input },
    ]),
    "p",
    ["p"]
  ),
  NFA: createFSA(["p", "q"], ["a"], { from: "p", to: "q", input: "" }, "p", ["p"]),
};

describe("what a caller can reach on a created machine", function () {
  for (const [type, machine] of Object.entries(MACHINES)) {
    describe(type, function () {
      it("is its methods, and nothing else", function () {
        const expected = METHODS.flatMap((method) => [method, ...OF_A_METHOD.map((name) => `${method}.${name}`)]);
        assert.sameMembers(reachableNames(machine), expected);
        assert.isEmpty(Reflect.ownKeys(machine));
      });

      for (const [part, { of, fields }] of Object.entries(PARTS)) {
        it(`is the content of ${part}, and nothing else`, function () {
          assert.sameMembers(reachableNames(of(machine)), fields);
        });
      }
    });
  }

  it("is described in the README, method by method", function () {
    const readme = readFileSync(resolve(import.meta.dirname, "../README.md"), "utf8");
    const functions = readme.slice(readme.indexOf("### Functions"), readme.indexOf("## Simulation"));
    assert.deepEqual([...new Set(functions.match(/\b(?:get|generate)[A-Z]\w*/g))].sort(), METHODS);
  });
});
