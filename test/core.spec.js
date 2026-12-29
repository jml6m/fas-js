/** The core: machines as numbers, without a name in sight. The expected values are written out. */
import { dfaTable, forEachEdge, nfaTable } from "../src/core/EdgeTable";
import { NfaRun, nextState } from "../src/core/Runs";

import { assert } from "chai";

function declared(edges) {
  return {
    origins: Uint32Array.from(edges, ([origin]) => origin),
    symbols: Uint32Array.from(edges, ([, symbol]) => symbol),
    destinations: Uint32Array.from(edges, ([, , destination]) => destination),
  };
}

// The arrays as lists, and the edges as [origin, symbol, destination] by the place they were declared in
function contents(table) {
  const { destinations, order, edgeStart, edgeSymbol } = table;
  const byPlace = [];
  forEachEdge(table, (origin, symbol, destination, place) => {
    byPlace[place] = [origin, symbol, destination];
  });
  return { destinations: [...destinations], order: [...order], edgeStart: [...edgeStart], edgeSymbol: [...edgeSymbol], byPlace };
}

// [origin, symbol, destination], declared in no particular order. Symbols 0 and 1, and 2 is ε in the NFA.
const DFA_EDGES = [
  [1, 1, 0],
  [0, 1, 1],
  [2, 0, 2],
  [1, 0, 1],
  [0, 0, 2],
  [2, 1, 0],
];
const NFA_EDGES = [
  [2, 2, 1],
  [0, 0, 1],
  [3, 1, 3],
  [0, 1, 0],
  [2, 0, 3],
  [0, 0, 0],
  [1, 1, 2],
];

describe("the edge table", function () {
  it("of a DFA has the edge of state q on symbol a at q * symbolCount + a, and stores nothing else about it", function () {
    assert.deepEqual(contents(dfaTable(declared(DFA_EDGES), 2)), {
      destinations: [2, 1, 1, 0, 2, 0],
      order: [4, 1, 3, 0, 2, 5],
      edgeStart: [],
      edgeSymbol: [],
      byPlace: DFA_EDGES,
    });
  });

  it("of an NFA is sorted by origin and symbol, with ε last and equal edges in declared order", function () {
    assert.deepEqual(contents(nfaTable(declared(NFA_EDGES), 5, 2)), {
      destinations: [1, 0, 0, 2, 3, 1, 3],
      order: [1, 5, 3, 6, 4, 0, 2],
      edgeStart: [0, 3, 4, 6, 7, 7],
      edgeSymbol: [0, 0, 1, 1, 0, 2, 1],
      byPlace: NFA_EDGES,
    });
  });

  it("of an NFA without edges is empty", function () {
    assert.deepEqual(contents(nfaTable(declared([]), 2, 1)), { destinations: [], order: [], edgeStart: [0, 0, 0], edgeSymbol: [], byPlace: [] });
  });

  it("refuses a state it does not have", function () {
    assert.throws(() => nextState(dfaTable(declared(DFA_EDGES), 2), 3, 0), RangeError);
  });
});

describe("a DFA step", function () {
  const table = dfaTable(declared(DFA_EDGES), 2);

  it("goes to the destination of the edge", function () {
    for (const [origin, symbol, destination] of DFA_EDGES) assert.strictEqual(nextState(table, origin, symbol), destination);
  });

  it("stays where it is on ε", function () {
    assert.strictEqual(nextState(table, 1, 2), 1);
  });
});

describe("an NFA run", function () {
  // The states after entering these states, and then after each symbol
  function trace(edges, stateCount, from, symbols) {
    const run = new NfaRun(nfaTable(declared(edges), stateCount, 2));
    run.enter(from);
    const steps = [run.states()];
    for (const symbol of symbols) {
      run.read(symbol);
      steps.push(run.states());
    }
    return steps;
  }

  it("is in every state the word can reach, those behind ε included", function () {
    assert.deepEqual(trace(NFA_EDGES, 5, [0], [0, 1, 1, 0]), [[0], [0, 1], [0, 1, 2], [0, 1, 2], [0, 1, 3]]);
  });

  it("starts in the states it is given and in those that ε leads to", function () {
    assert.deepEqual(trace(NFA_EDGES, 5, [3, 2], []), [[1, 2, 3]]);
  });

  it("does not move on ε", function () {
    assert.deepEqual(trace(NFA_EDGES, 5, [2], [2, 2]), [
      [1, 2],
      [1, 2],
      [1, 2],
    ]);
  });

  it("is in no state once nothing can read the symbol, and stays there", function () {
    assert.deepEqual(trace(NFA_EDGES, 5, [4], [0, 1]), [[4], [], []]);
  });

  it("follows ε around a cycle once", function () {
    const cycle = [
      [0, 2, 1],
      [1, 2, 2],
      [2, 2, 0],
      [2, 0, 3],
    ];
    assert.deepEqual(trace(cycle, 4, [1], [0]), [[0, 1, 2], [3]]);
  });

  it("forgets the earlier states when it enters others", function () {
    const run = new NfaRun(nfaTable(declared(NFA_EDGES), 5, 2));
    run.enter([0, 3]);
    run.enter([2]);
    assert.deepEqual(run.states(), [1, 2]);
    assert.deepEqual(
      [0, 1, 2, 3, 4].map((state) => run.has(state)),
      [false, true, true, false, false]
    );
  });

  it("gives out a list of its own each time", function () {
    const run = new NfaRun(nfaTable(declared(NFA_EDGES), 5, 2));
    run.enter([0]);
    run.states().push(4);
    assert.deepEqual(run.states(), [0]);
  });
});
