/**
 * Machines whose generateDigraph() text is pinned byte for byte in test/fixtures/digraph/.
 * Each `args` is a createFSA argument list; `fixture` is the file name without its extension.
 * `drawn` is the machine the drawing must show, written out by hand: only what the start state reaches,
 * and one transition for each destination.
 */

// Every state moves to the next one on "0", and the last moves back to the first
const ring = (states) => states.map((from, i) => ({ from, to: states[(i + 1) % states.length], input: "0" }));

const KEYWORDS = ["node", "edge", "graph", "digraph", "subgraph", "strict", "Node", "EDGE"];
const QUOTED = ["q 1", "1a", 'a"b', "a\\b", "a\\", "a:b", "a-b", "<b>", '"', '\\"', " ", "1.2.3", "a.b", "-"];
const BARE = ["q0", "_x", "é", "状態", "🙂", "1", "-1.5", ".5", "7.", "Q_9", "ε"];

export const digraphCases = [
  {
    fixture: "colliding-names",
    about: "two pairs of states whose names joined together are both 'abc'",
    args: [
      ["a", "ab", "bc", "c"],
      ["x", "y"],
      [
        { from: "a", to: "bc", input: "x" },
        { from: "a", to: "a", input: "y" },
        { from: "ab", to: "c", input: "x" },
        { from: "ab", to: "ab", input: "y" },
        { from: "bc", to: "ab", input: "x" },
        { from: "bc", to: "bc", input: "y" },
        { from: "c", to: "c", input: "x" },
        { from: "c", to: "a", input: "y" },
      ],
      "a",
      ["c"],
    ],
    drawn: {
      states: ["a", "ab", "bc", "c"],
      start: "a",
      accepts: ["c"],
      transitions: [
        { from: "a", to: "bc", input: "x" },
        { from: "a", to: "a", input: "y" },
        { from: "ab", to: "c", input: "x" },
        { from: "ab", to: "ab", input: "y" },
        { from: "bc", to: "ab", input: "x" },
        { from: "bc", to: "bc", input: "y" },
        { from: "c", to: "c", input: "x" },
        { from: "c", to: "a", input: "y" },
      ],
    },
  },
  {
    fixture: "keyword-names",
    about: "states named like DOT keywords, in any letter case",
    args: [KEYWORDS, ["0"], ring(KEYWORDS), "node", ["graph", "EDGE"]],
    drawn: {
      states: ["node", "edge", "graph", "digraph", "subgraph", "strict", "Node", "EDGE"],
      start: "node",
      accepts: ["graph", "EDGE"],
      transitions: [
        { from: "node", to: "edge", input: "0" },
        { from: "edge", to: "graph", input: "0" },
        { from: "graph", to: "digraph", input: "0" },
        { from: "digraph", to: "subgraph", input: "0" },
        { from: "subgraph", to: "strict", input: "0" },
        { from: "strict", to: "Node", input: "0" },
        { from: "Node", to: "EDGE", input: "0" },
        { from: "EDGE", to: "node", input: "0" },
      ],
    },
  },
  {
    fixture: "quoted-names",
    about: "names DOT cannot read bare: spaces, punctuation, quotes, backslashes",
    args: [QUOTED, ["0"], ring(QUOTED), "q 1", ['a"b', "a\\", " "]],
    drawn: {
      states: ["q 1", "1a", 'a"b', "a\\b", "a\\", "a:b", "a-b", "<b>", '"', '\\"', " ", "1.2.3", "a.b", "-"],
      start: "q 1",
      accepts: ['a"b', "a\\", " "],
      transitions: [
        { from: "q 1", to: "1a", input: "0" },
        { from: "1a", to: 'a"b', input: "0" },
        { from: 'a"b', to: "a\\b", input: "0" },
        { from: "a\\b", to: "a\\", input: "0" },
        { from: "a\\", to: "a:b", input: "0" },
        { from: "a:b", to: "a-b", input: "0" },
        { from: "a-b", to: "<b>", input: "0" },
        { from: "<b>", to: '"', input: "0" },
        { from: '"', to: '\\"', input: "0" },
        { from: '\\"', to: " ", input: "0" },
        { from: " ", to: "1.2.3", input: "0" },
        { from: "1.2.3", to: "a.b", input: "0" },
        { from: "a.b", to: "-", input: "0" },
        { from: "-", to: "q 1", input: "0" },
      ],
    },
  },
  {
    fixture: "bare-names",
    about: "names DOT reads bare: identifiers, non-ASCII letters, numbers",
    args: [BARE, ["0"], ring(BARE), "q0", ["é", "-1.5"]],
    drawn: {
      states: ["q0", "_x", "é", "状態", "🙂", "1", "-1.5", ".5", "7.", "Q_9", "ε"],
      start: "q0",
      accepts: ["é", "-1.5"],
      transitions: [
        { from: "q0", to: "_x", input: "0" },
        { from: "_x", to: "é", input: "0" },
        { from: "é", to: "状態", input: "0" },
        { from: "状態", to: "🙂", input: "0" },
        { from: "🙂", to: "1", input: "0" },
        { from: "1", to: "-1.5", input: "0" },
        { from: "-1.5", to: ".5", input: "0" },
        { from: ".5", to: "7.", input: "0" },
        { from: "7.", to: "Q_9", input: "0" },
        { from: "Q_9", to: "ε", input: "0" },
        { from: "ε", to: "q0", input: "0" },
      ],
    },
  },
  {
    fixture: "comma-in-start-state-name",
    about: "a state name with a comma can only be an origin, so it is the start state here",
    args: [
      ["a,b", "z"],
      ["0"],
      [
        { from: "a,b", to: "z", input: "0" },
        { from: "z", to: "z", input: "0" },
      ],
      "a,b",
      ["z"],
    ],
    drawn: {
      states: ["a,b", "z"],
      start: "a,b",
      accepts: ["z"],
      transitions: [
        { from: "a,b", to: "z", input: "0" },
        { from: "z", to: "z", input: "0" },
      ],
    },
  },
  {
    fixture: "start-marker",
    about: "states named like the start marker and like its first replacement",
    args: [["qi", "qi_", "b"], ["0"], ring(["qi", "qi_", "b"]), "qi", ["b"]],
    drawn: {
      states: ["qi", "qi_", "b"],
      start: "qi",
      accepts: ["b"],
      transitions: [
        { from: "qi", to: "qi_", input: "0" },
        { from: "qi_", to: "b", input: "0" },
        { from: "b", to: "qi", input: "0" },
      ],
    },
  },
  {
    fixture: "symbols",
    about: 'symbols that need escaping in a label: ", \\, a comma, a literal ε next to an ε-transition',
    args: [
      ["p", "q", "r"],
      ['"', "\\", ",", "ε", "a,b", "up", "0"],
      [
        { from: "p", to: "q", input: '"' },
        { from: "p", to: "q", input: "\\" },
        { from: "p", to: "q", input: "," },
        { from: "p", to: "q", input: "ε" },
        { from: "p", to: "q", input: "" },
        { from: "p", to: "q", input: "a,b" },
        { from: "q", to: "r", input: "up" },
        { from: "q", to: "r,q", input: "0" },
        { from: "r", to: "p", input: "" },
        { from: "r", to: "r", input: "\\" },
        { from: "r", to: "r", input: "ε" },
      ],
      "p",
      ["r"],
    ],
    drawn: {
      states: ["p", "q", "r"],
      start: "p",
      accepts: ["r"],
      transitions: [
        { from: "p", to: "q", input: '"' },
        { from: "p", to: "q", input: "\\" },
        { from: "p", to: "q", input: "," },
        { from: "p", to: "q", input: "ε" },
        { from: "p", to: "q", input: "" },
        { from: "p", to: "q", input: "a,b" },
        { from: "q", to: "r", input: "up" },
        { from: "q", to: "r", input: "0" },
        { from: "q", to: "q", input: "0" },
        { from: "r", to: "p", input: "" },
        { from: "r", to: "r", input: "\\" },
        { from: "r", to: "r", input: "ε" },
      ],
    },
  },
  {
    fixture: "unreachable-states",
    about: "states the start state cannot reach, one of them an accept state",
    args: [
      ["q1", "q2", "dead", "lost"],
      ["a", "b"],
      [
        { from: "q1", to: "q2", input: "a" },
        { from: "q1", to: "q1", input: "b" },
        { from: "q2", to: "q1", input: "a" },
        { from: "q2", to: "q2", input: "b" },
        { from: "dead", to: "q1", input: "a" },
        { from: "dead", to: "dead", input: "b" },
        { from: "lost", to: "dead", input: "a" },
        { from: "lost", to: "lost", input: "b" },
      ],
      "q1",
      ["q2", "dead"],
    ],
    drawn: {
      states: ["q1", "q2"],
      start: "q1",
      accepts: ["q2"],
      transitions: [
        { from: "q1", to: "q2", input: "a" },
        { from: "q1", to: "q1", input: "b" },
        { from: "q2", to: "q1", input: "a" },
        { from: "q2", to: "q2", input: "b" },
      ],
    },
  },
  {
    fixture: "no-edges",
    about: "an NFA whose start state has no transition out",
    args: [["s", "t"], ["a"], [{ from: "t", to: "t,s", input: "a" }], "s", ["s"]],
    drawn: {
      states: ["s"],
      start: "s",
      accepts: ["s"],
      transitions: [],
    },
  },
];
