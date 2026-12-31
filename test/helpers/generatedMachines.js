/** What the tests with generated input are made of: names, machines, and words for them. */
import * as fc from "fast-check";

// Text that JavaScript, DOT or Graphviz could take for something else, and parts of such text
const AWKWARD = [
  "__proto__",
  "constructor",
  "toString",
  "node",
  "qi",
  "_",
  "0",
  "1",
  "-",
  ".",
  " ",
  '"',
  "\\",
  "&",
  "&lt;",
  "lt;",
  "#60;",
  "%",
  "<",
  ">",
  "->",
  ";",
  "[",
  "]",
];
const LETTERS = ["a", "b", "ε", "é", "🙂"];

const nameOf = (parts) => fc.array(fc.constantFrom(...parts), { minLength: 1, maxLength: 3 }).map((chosen) => chosen.join(""));

/** A name that a state can have in every place. With a comma in it, it can't be a destination of an NFA. */
const stateName = nameOf([...LETTERS, ...AWKWARD]);
const symbolName = nameOf([...LETTERS, ...AWKWARD, ","]);

const listOf = (item, maxLength) => fc.uniqueArray(item, { minLength: 1, maxLength });

/** A DFA. The first symbol leads from each state to the next one, so the start state reaches them all. */
function dfaWith(states, alphabet) {
  const other = fc.constantFrom(...states);
  const targets = fc.array(fc.array(other, { minLength: alphabet.length, maxLength: alphabet.length }), { minLength: states.length, maxLength: states.length });
  return targets.map((table) => {
    const transitions = table.flatMap((row, i) => row.map((to, j) => ({ from: states[i], to: j === 0 ? (states[i + 1] ?? to) : to, input: alphabet[j] })));
    return { type: "DFA", transitions, drawn: transitions };
  });
}

/**
 * An NFA. A chain of transitions leads through all states, and more are added. Transitions that share
 * `from` and `input` are written as one with several destinations, and one of them can be repeated.
 * `drawn` has them one by one, each of them once.
 */
function nfaWith(states, alphabet) {
  const input = fc.constantFrom("", ...alphabet);
  const chain = fc.tuple(...states.map(() => input)).map((inputs) => inputs.map((read, i) => ({ from: states[i], to: states[i + 1] ?? states[i], input: read })));
  const more = fc.array(fc.record({ from: fc.constantFrom(...states), to: fc.constantFrom(...states), input }), { maxLength: 8 });
  return fc.tuple(chain, more).map(([first, others]) => {
    // Without a transition on ε or with several destinations, the definition would be one of a DFA
    const all = [{ from: states[0], to: states[0], input: "" }, ...first, ...others];
    const drawn = [...new Map(all.map((transition) => [JSON.stringify([transition.from, transition.input, transition.to]), transition])).values()];
    const joined = new Map();
    for (const { from, to, input: read } of all) {
      const key = JSON.stringify([from, read]);
      const transition = joined.get(key);
      if (transition) transition.to += `,${to}`;
      else joined.set(key, { from, to, input: read });
    }
    return { type: "NFA", transitions: [...joined.values()], drawn };
  });
}

/**
 * A machine whose states can all be reached: its `type`, the `definition` for createFSA(), the
 * transitions one by one (`drawn`), and a `word` of its symbols.
 */
export const machine = fc
  .tuple(listOf(stateName, 5), listOf(symbolName, 4))
  .chain(([states, alphabet]) =>
    fc
      .tuple(fc.oneof(dfaWith(states, alphabet), nfaWith(states, alphabet)), fc.subarray(states), fc.array(fc.constantFrom(...alphabet), { maxLength: 8 }))
      .map(([{ type, transitions, drawn }, accepts, word]) => ({ type, definition: { states, alphabet, transitions, start: states[0], accepts }, drawn, word }))
  );

const anything = fc.oneof(
  fc.anything({
    withBigInt: true,
    withBoxedValues: true,
    withDate: true,
    withMap: true,
    withNullPrototype: true,
    withSet: true,
    withSparseArray: true,
    withTypedArray: true,
  }),
  fc.constantFrom(Symbol("s"), () => "0", class {}, NaN)
);
// Close to what is right, so that a call gets past the first check
const almost = fc.oneof(fc.constantFrom("", ",", "a,b", "p", "q", "0", "1"), fc.constantFrom(...AWKWARD));

/** Any value at all, half of the time a string or a list of strings that could almost be right. */
export const anyArgument = fc.oneof(anything, almost, fc.array(almost, { maxLength: 4 }), fc.array(fc.oneof(almost, anything), { maxLength: 4 }));

export const anyTransitions = fc.oneof(
  anything,
  fc.array(fc.record({ from: almost, to: almost, input: almost }), { maxLength: 4 }),
  fc.array(fc.record({ from: anyArgument, to: anyArgument, input: anyArgument }, { requiredKeys: [] }), { maxLength: 4 })
);
