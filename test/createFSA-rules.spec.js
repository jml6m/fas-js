/**
 * createFSA refuses a definition the README rules out: a state name listed twice, an accept state
 * that is not a state, and an alphabet without symbols. What stays valid is checked alongside.
 */
import { assert } from "chai";

import { ErrorCode } from "../src/constants/errors";
import { createFSA, simulateFSA } from "../src/modules";

function assertThrowsCode(fn, code) {
  let thrown;
  try {
    fn();
  } catch (error) {
    thrown = error;
  }
  assert.instanceOf(thrown, Error, "nothing was thrown");
  assert.equal(thrown.message, code);
}

// Two states over one symbol, once as a DFA and once as an NFA. Both accept "0" when b accepts.
const DFA_MOVES = [
  { from: "a", to: "b", input: "0" },
  { from: "b", to: "a", input: "0" },
];
const NFA_MOVES = [
  { from: "a", to: "a,b", input: "0" },
  { from: "b", to: "a", input: "" },
];

for (const [kind, moves] of [
  ["DFA", DFA_MOVES],
  ["NFA", NFA_MOVES],
]) {
  describe(`createFSA input rules, on a${kind === "NFA" ? "n" : ""} ${kind}`, function () {
    it("builds the machine when every rule is met", function () {
      const fsa = createFSA(["a", "b"], "0", moves, "a", ["b"]);
      assert.equal(fsa.getType(), kind);
      assert.isTrue(simulateFSA("0", fsa));
    });

    describe("a state name listed twice in Q", function () {
      it("is rejected with E-002", function () {
        assertThrowsCode(() => createFSA(["a", "b", "a"], "0", moves, "a", ["b"]), ErrorCode.DUPLICATE_STATE_NAMES);
        assertThrowsCode(() => createFSA(["a", "b", "b"], "0", moves, "a", ["b"]), ErrorCode.DUPLICATE_STATE_NAMES);
        assertThrowsCode(() => createFSA(["a", "a", "b"], "0", moves, "a", []), ErrorCode.DUPLICATE_STATE_NAMES);
      });

      it("is not confused with a name used once in Q, as the start state and in F", function () {
        const fsa = createFSA(["a", "b"], "0", moves, "a", ["a"]);
        assert.deepEqual(
          [...fsa.getStates()].map((state) => state.name),
          ["a", "b"]
        );
        assert.isTrue(simulateFSA("", fsa));
      });
    });

    describe("a state name listed twice in F", function () {
      it("is rejected with E-002", function () {
        assertThrowsCode(() => createFSA(["a", "b"], "0", moves, "a", ["b", "b"]), ErrorCode.DUPLICATE_STATE_NAMES);
        assertThrowsCode(() => createFSA(["a", "b"], "0", moves, "a", ["a", "b", "a"]), ErrorCode.DUPLICATE_STATE_NAMES);
      });

      it("is rejected with E-002 when the name is not a state either", function () {
        assertThrowsCode(() => createFSA(["a", "b"], "0", moves, "a", ["zz", "zz"]), ErrorCode.DUPLICATE_STATE_NAMES);
      });

      it("is not confused with every state accepting once", function () {
        const fsa = createFSA(["a", "b"], "0", moves, "a", ["a", "b"]);
        assert.lengthOf([...fsa.getAcceptStates()], 2);
      });
    });

    describe("a start state that is not in Q", function () {
      it("is rejected with E-004", function () {
        assertThrowsCode(() => createFSA(["a", "b"], "0", moves, "zz", ["b"]), ErrorCode.START_STATE_NOT_FOUND);
        assertThrowsCode(() => createFSA(["a", "b"], "0", moves, "", ["b"]), ErrorCode.START_STATE_NOT_FOUND);
      });
    });

    describe("a transition with a state that is not in Q", function () {
      it("is rejected with E-006 when the transition starts there", function () {
        assertThrowsCode(() => createFSA(["a", "b"], "0", [...moves, { from: "zz", to: "a", input: "0" }], "a", ["b"]), ErrorCode.ORIGIN_STATE_NOT_FOUND);
      });

      it("is rejected with E-007 when the transition leads there", function () {
        assertThrowsCode(() => createFSA(["a", "b"], "0", [{ from: "a", to: "zz", input: "0" }, ...moves.slice(1)], "a", ["b"]), ErrorCode.DEST_STATE_NOT_FOUND);
      });
    });

    describe("a transition with an empty state name", function () {
      it("is rejected with E-011", function () {
        for (const empty of [{ from: "" }, { to: "" }]) {
          assertThrowsCode(() => createFSA(["a", "b"], "0", [{ ...moves[0], ...empty }, moves[1]], "a", ["b"]), ErrorCode.INVALID_TRANSITION_OBJECT);
        }
      });
    });

    describe("no states", function () {
      it("is rejected, because the start state is not one of them", function () {
        assertThrowsCode(() => createFSA([], "0", [], "a", []), ErrorCode.START_STATE_NOT_FOUND);
      });
    });

    describe("an accept state that is not in Q", function () {
      it("is rejected with E-005 in an array", function () {
        assertThrowsCode(() => createFSA(["a", "b"], "0", moves, "a", ["zz"]), ErrorCode.ACCEPTS_NOT_SUBSET);
        assertThrowsCode(() => createFSA(["a", "b"], "0", moves, "a", ["b", "zz"]), ErrorCode.ACCEPTS_NOT_SUBSET);
      });

      it("is rejected with E-005 as a single string, the same as in an array", function () {
        assertThrowsCode(() => createFSA(["a", "b"], "0", moves, "a", "zz"), ErrorCode.ACCEPTS_NOT_SUBSET);
      });

      it("is rejected with E-005 when it is the empty string", function () {
        assertThrowsCode(() => createFSA(["a", "b"], "0", moves, "a", ""), ErrorCode.ACCEPTS_NOT_SUBSET);
        assertThrowsCode(() => createFSA(["a", "b"], "0", moves, "a", [""]), ErrorCode.ACCEPTS_NOT_SUBSET);
      });

      it("a single string that is a state gives that one accept state", function () {
        const fsa = createFSA(["a", "b"], "0", moves, "a", "b");
        assert.deepEqual(
          [...fsa.getAcceptStates()].map((state) => state.name),
          ["b"]
        );
        assert.isTrue(simulateFSA("0", fsa));
        assert.isFalse(simulateFSA("", fsa));
      });
    });

    describe("an alphabet without symbols", function () {
      it("is rejected with E-014 as an empty string and as an empty array", function () {
        assertThrowsCode(() => createFSA(["a", "b"], "", moves, "a", ["b"]), ErrorCode.EMPTY_ALPHABET);
        assertThrowsCode(() => createFSA(["a", "b"], [], moves, "a", ["b"]), ErrorCode.EMPTY_ALPHABET);
      });

      it("is rejected with E-014 when the empty string is its only member", function () {
        assertThrowsCode(() => createFSA(["a", "b"], [""], moves, "a", ["b"]), ErrorCode.EMPTY_ALPHABET);
      });

      it("is rejected with E-014 even when the machine has no transitions that need a symbol", function () {
        const noSymbolMoves = kind === "NFA" ? [{ from: "a", to: "b", input: "" }] : [];
        assertThrowsCode(() => createFSA(["a", "b"], "", noSymbolMoves, "a", ["b"]), ErrorCode.EMPTY_ALPHABET);
      });
    });

    describe("the empty language", function () {
      it("is still a valid machine: no accept states, and every input is rejected", function () {
        const fsa = createFSA(["a", "b"], "0", moves, "a", []);
        assert.lengthOf([...fsa.getAcceptStates()], 0);
        for (const word of ["", "0", "00", "000"]) assert.isFalse(simulateFSA(word, fsa), `"${word}"`);
      });
    });
  });
}

describe("createFSA input rules, on the transitions of a DFA", function () {
  it("one that is missing is rejected with E-008, also when there are none at all", function () {
    assertThrowsCode(() => createFSA(["a", "b"], "0", DFA_MOVES.slice(1), "a", ["b"]), ErrorCode.MISSING_REQUIRED_TRANSITION);
    assertThrowsCode(() => createFSA(["a", "b"], "0", [], "a", ["b"]), ErrorCode.MISSING_REQUIRED_TRANSITION);
  });

  it("a second one for the same state and symbol is rejected with E-012, wherever it leads", function () {
    for (const to of ["a", "b"]) {
      assertThrowsCode(() => createFSA(["a", "b"], "0", [...DFA_MOVES, { from: "a", to, input: "0" }], "a", ["b"]), ErrorCode.DUPLICATE_TRANSITION_OBJECT);
    }
  });
});

describe("createFSA input rules, on a list of destinations", function () {
  it("one that is not in Q, or an empty one, is rejected with E-007", function () {
    for (const to of ["a,zz", "zz,a", "a,"]) {
      assertThrowsCode(() => createFSA(["a", "b"], "0", [{ from: "a", to, input: "0" }], "a", ["b"]), ErrorCode.DEST_STATE_NOT_FOUND);
    }
  });
});

describe("createFSA input rules, on an NFA whose alphabet lists the empty string", function () {
  it("builds the machine when there is a symbol next to it", function () {
    const fsa = createFSA(["a", "b"], ["0", ""], NFA_MOVES, "a", ["b"]);
    assert.equal(fsa.getType(), "NFA");
    assert.isTrue(simulateFSA("0", fsa));
  });
});
