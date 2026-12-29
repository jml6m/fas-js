/**
 * What a machine answers for a word: simulateFSA(), and stepOnceFSA() one symbol at a time. The files
 * in fixtures/words/ are the only list of the cases. A case is two files with the same name:
 *
 *   machines/<name>.json  the input: `definition` is what createFSA gets
 *   answers/<name>.json   the expected output: the type of the machine, and for each word whether it is
 *                         accepted, where it ends, and the states reached before and after each symbol
 *
 * The answers follow from the definition of the machine. They were not recorded from the library.
 */
import { assert } from "chai";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { createFSA, simulateFSA, stepOnceFSA } from "../src/modules";
import { fixtureNames } from "./helpers/fixtureNames.js";

const FIXTURES = resolve(import.meta.dirname, "fixtures/words");
const readCase = (kind, name) => JSON.parse(readFileSync(join(FIXTURES, kind, `${name}.json`), "utf8"));

// A DFA is in one state. An NFA is in a set of them, and the order of the array is not part of the answer
function assertStates(actual, expected) {
  if (Array.isArray(expected)) assert.sameMembers(actual, expected);
  else assert.strictEqual(actual, expected);
}

describe("a word on a machine", function () {
  for (const name of fixtureNames(FIXTURES, { machines: ".json", answers: ".json" })) {
    const { about, definition } = readCase("machines", name);
    const { type, words } = readCase("answers", name);

    describe(`${name}: ${about}`, function () {
      const { states, alphabet, transitions, start, accepts } = definition;
      let fsa;

      before(function () {
        fsa = createFSA(states, alphabet, transitions, start, accepts);
      });

      it(`is ${type === "DFA" ? "a DFA" : "an NFA"}`, function () {
        assert.strictEqual(fsa.getType(), type);
      });

      for (const { word, accepted, ends, reached } of words) {
        it(`${accepted ? "accepts" : "rejects"} "${word}"`, function () {
          assert.strictEqual(simulateFSA(word, fsa), accepted);
          assertStates(simulateFSA(word, fsa, false, true), ends);
        });

        it(`goes through the same states for "${word}", one step at a time`, function () {
          // A step on the empty string shows the states before any symbol is read
          const [first, ...rest] = reached;
          let current = stepOnceFSA("", start, fsa);
          assertStates(current, first);
          assert.lengthOf(rest, word.length);
          for (const [index, expected] of rest.entries()) {
            // Without that step, the first symbol gives the same states
            if (index === 0) assertStates(stepOnceFSA(word[0], start, fsa), expected);
            current = stepOnceFSA(word[index], current, fsa);
            assertStates(current, expected);
          }
        });
      }
    });
  }
});
