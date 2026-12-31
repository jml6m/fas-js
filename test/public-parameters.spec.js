/**
 * The built package does what its published types say. A call throws a TypeError when one of its values doesn't
 * fit the type in index.d.ts, and only then. The parameters are read from that file, so there is no list of them here.
 */
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { assert } from "chai";

import { PUBLIC_API_EXPORTS } from "./helpers/publicApiContract.js";
import { FITS, MISSING_FIELD, publishedParameters, WRONG_TYPE } from "./helpers/publishedParameters.js";

const LIB = resolve(import.meta.dirname, "../lib");
const LOOP = { from: "p", to: "p", input: "0" };
const EPSILON = { from: "p", to: "p,q", input: "" };

// Valid calls of each function. An optional parameter doesn't have to be in them.
const validCalls = (dfa, nfa) => ({
  createFSA: [
    ["p", "0", LOOP, "p", "p"],
    [["p", "q"], ["0"], [LOOP, EPSILON], "p", ["q"]],
  ],
  simulateFSA: [
    ["0", dfa],
    [["0"], nfa, true, true],
  ],
  stepOnceFSA: [
    ["0", "p", dfa],
    ["0", ["p"], nfa, true],
  ],
});

// One of each kind of value, by a name for the message
const values = (machine) => ({
  undefined: undefined,
  null: null,
  true: true,
  false: false,
  0: 0,
  1: 1,
  NaN: NaN,
  "a bigint": 1n,
  "a symbol": Symbol("p"),
  "an empty string": "",
  '"p"': "p",
  '"0"': "0",
  '"false"': "false",
  "an empty list": [],
  "a list with a string": ["p"],
  "a list with a number": [1],
  "a list with a list": [["p"]],
  "a list with undefined": [undefined],
  "a list with a hole": Array(1),
  "an empty object": {},
  "a transition": LOOP,
  "a transition with one field": { from: "p" },
  "a transition with a number": { ...LOOP, to: 1 },
  "a function": () => "p",
  "a String object": new String("p"),
  "a Date": new Date(0),
  "a Map": new Map(),
  "a Set": new Set(["p"]),
  "a typed array": new Uint8Array(1),
  "an object without a prototype": Object.create(null),
  "a machine": machine,
  "a proxy of a machine": new Proxy(machine, {}),
  "an object that inherits from a machine": Object.create(machine),
});

/** Every place in the arguments that holds a value: an argument, an item of a list, a field of a transition */
function places(value, path = []) {
  const inside = Array.isArray(value) || Object.getPrototypeOf(value ?? "") === Object.prototype ? Object.keys(value) : [];
  return [...(path.length > 0 ? [path] : []), ...inside.flatMap((key) => places(value[key], [...path, key]))];
}

function replaced(target, [key, ...rest], value) {
  const copy = Array.isArray(target) ? [...target] : { ...target };
  copy[key] = rest.length > 0 ? replaced(target[key], rest, value) : value;
  return copy;
}

const A_RESULT = "a result";
const TYPE_ERROR = "a TypeError";

// What a call has to do. A value of the right type can still break a rule, which has its own error code.
const EXPECTED = {
  [FITS]: { text: "no TypeError", met: (outcome) => outcome !== TYPE_ERROR },
  [WRONG_TYPE]: { text: "a TypeError", met: (outcome) => outcome === TYPE_ERROR },
  [MISSING_FIELD]: { text: "E-011", met: (outcome) => outcome === "E-011" },
};

describe("the public functions and their published types (#651)", function () {
  let api, parameters, calls, kinds;

  before(async function () {
    this.timeout(30_000);
    api = await import(pathToFileURL(join(LIB, "index.js")).href);
    const dfa = api.createFSA("p", "0", LOOP, "p", "p");
    const nfa = api.createFSA(["p", "q"], "0", [LOOP, EPSILON], "p", "q");
    parameters = publishedParameters(join(LIB, "index.d.ts"), (value, name) => name === "FSA" && [dfa, nfa].includes(value));
    calls = validCalls(dfa, nfa);
    kinds = values(dfa);
  });

  const run = (name, args) => {
    const { log, error } = console;
    console.log = console.error = () => {};
    try {
      api[name](...args);
      return A_RESULT;
    } catch (thrown) {
      return thrown instanceof TypeError ? TYPE_ERROR : thrown.message;
    } finally {
      Object.assign(console, { log, error });
    }
  };

  const expected = (name, args) => {
    const results = parameters[name].map(({ optional, check }, i) => (optional && args[i] === undefined ? FITS : check(args[i])));
    return EXPECTED[results.find((result) => result !== FITS) ?? FITS];
  };

  it("have a valid call in this test for each function", function () {
    assert.sameMembers(Object.keys(calls), Object.keys(api));
    assert.sameMembers(Object.keys(parameters), Object.keys(api));
    for (const [name, examples] of Object.entries(calls)) {
      for (const args of examples) {
        assert.equal(expected(name, args), EXPECTED[FITS], name);
        assert.equal(run(name, args), A_RESULT, name);
      }
    }
  });

  for (const name of PUBLIC_API_EXPORTS) {
    it(`agree for every parameter of ${name}, and every item and field in it`, function () {
      const different = [];
      for (const example of calls[name]) {
        const args = parameters[name].map((_, i) => example[i]);
        for (const place of places(args)) {
          for (const [kind, value] of Object.entries(kinds)) {
            const changed = replaced(args, place, value);
            const [want, have] = [expected(name, changed), run(name, changed)];
            if (!want.met(have)) different.push(`${[parameters[name][place[0]].name, ...place.slice(1)].join(".")} = ${kind}: ${have}, not ${want.text}`);
          }
        }
      }
      assert.deepEqual(different, []);
    });
  }
});
