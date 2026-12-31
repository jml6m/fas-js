/** statesAfter(): checked against the answers in fixtures/words/, which follow from the definition of each machine. */
import { assert } from "chai";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { fixtureNames } from "./helpers/fixtureNames.js";
import { statesAfter } from "./helpers/pathSearch.js";

const FIXTURES = resolve(import.meta.dirname, "fixtures/words");
const readCase = (kind, name) => JSON.parse(readFileSync(join(FIXTURES, kind, `${name}.json`), "utf8"));

describe("statesAfter()", function () {
  for (const name of fixtureNames(FIXTURES, { machines: ".json", answers: ".json" })) {
    it(`finds the states of every word in ${name}`, function () {
      const { transitions, start } = readCase("machines", name).definition;
      for (const { word, reached } of readCase("answers", name).words) {
        const symbols = [...word];
        for (const [length, states] of reached.entries()) {
          assert.sameMembers(statesAfter(transitions, start, symbols.slice(0, length)), [states].flat(), `${word}, ${length} read`);
        }
      }
    });
  }
});
