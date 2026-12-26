import type { Alphabet, State, Transition } from "../components";
import { ErrorCode } from "../constants/errors";
import { EMPTY_SYMBOL } from "../constants/symbols";

// Transition function according to NFA rules: ε (the empty string) is allowed as input, and no transition is required
export function validateNFATransitions(_states: Set<State>, _tfunc: Set<Transition>, _alph: Alphabet): Set<Transition> {
  const newTFunc = new Set<Transition>(); // Will contain only necessary transitions
  const symbols = new Set<string>();
  for (const symbol of _alph.sigma) symbols.add(symbol);
  // The first copy of a triple is kept. A map makes that check linear in the number of transitions.
  const seen = new Map<State, Map<string, Set<State>>>();

  for (const _t of _tfunc) {
    // Check for valid states
    if (!_states.has(_t.origin)) {
      console.error("Origin state was invalid: %o", JSON.stringify(_t.origin));
      throw new Error(ErrorCode.ORIGIN_STATE_NOT_FOUND);
    }
    if (!_states.has(_t.dest)) {
      console.error("Dest state was invalid: %o", JSON.stringify(_t.dest));
      throw new Error(ErrorCode.DEST_STATE_NOT_FOUND);
    }

    let bySymbol = seen.get(_t.origin);
    if (bySymbol === undefined) {
      bySymbol = new Map();
      seen.set(_t.origin, bySymbol);
    }
    let dests = bySymbol.get(_t.input);
    if (dests === undefined) {
      dests = new Set();
      bySymbol.set(_t.input, dests);
    }
    if (dests.has(_t.dest)) continue;
    dests.add(_t.dest);

    if (!symbols.has(_t.input) && _t.input !== EMPTY_SYMBOL) throw new Error(ErrorCode.INVALID_INPUT_CHAR);
    newTFunc.add(_t);
  }

  return newTFunc;
}
