/**
 * Everything a caller can reach on a machine from createFSA(). The README describes it, and these lists
 * are the whole of it: a new method, field or static member fails here until it is meant to be public.
 */
import { assert } from "chai";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { createFSA } from "../src/modules";

// JavaScript puts the class on every object. simulateFSA and stepOnceFSA refuse a machine that a caller makes with it.
const CLASS = "constructor";
const METHODS = ["generateDigraph", "getAcceptStates", "getAlphabet", "getStartState", "getStates", "getTFunc", "getType"];
// What every class has
const OF_A_CLASS = ["length", "name", "prototype"];

const MACHINES = {
  DFA: createFSA(["p"], ["a"], { from: "p", to: "p", input: "a" }, "p", ["p"]),
  NFA: createFSA(["p"], ["a"], { from: "p", to: "p", input: "" }, "p", ["p"]),
};

/** The names of an object and of everything it inherits, up to what every object has. */
function reachable(object, end) {
  const names = new Set();
  for (let level = object; level !== end; level = Object.getPrototypeOf(level)) for (const name of Reflect.ownKeys(level)) names.add(name);
  return [...names].sort();
}

const members = (object) => reachable(object, Object.prototype);
const statics = (object) => reachable(object.constructor, Function.prototype);

describe("what a caller can reach on a created machine", function () {
  for (const [type, machine] of Object.entries(MACHINES)) {
    describe(type, function () {
      it("is its methods and its class, and no field", function () {
        assert.sameMembers(members(machine), [CLASS, ...METHODS]);
        assert.isEmpty(Reflect.ownKeys(machine));
      });

      it("is nothing on its class", function () {
        assert.deepEqual(statics(machine), OF_A_CLASS);
      });

      it("is the content of its parts, and nothing more", function () {
        const [transition] = machine.getTFunc();
        for (const [part, fields] of [
          [machine.getStartState(), ["name"]],
          [machine.getAlphabet(), ["sigma"]],
          [transition, ["dest", "input", "origin"]],
        ]) {
          assert.sameMembers(members(part), [CLASS, ...fields]);
          assert.deepEqual(statics(part), OF_A_CLASS);
        }
      });
    });
  }

  it("is described in the README, method by method", function () {
    const readme = readFileSync(resolve(import.meta.dirname, "../README.md"), "utf8");
    const functions = readme.slice(readme.indexOf("### Functions"), readme.indexOf("## Simulation"));
    assert.deepEqual([...new Set(functions.match(/\b(?:get|generate)[A-Z]\w*/g))].sort(), METHODS);
  });
});
