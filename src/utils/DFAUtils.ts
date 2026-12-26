import type { Alphabet, State, Transition } from "../components";
import { ErrorCode } from "../constants/errors";
import { EMPTY_SYMBOL } from "../constants/symbols";

/*
 * Transition function should only contain states in Q, and one transition should exist
 * for each combination of Q x Σ
 */
export function validateDFATransitions(_states: Set<State>, _tfunc: Set<Transition>, _alph: Alphabet): Set<Transition> {
  const newTFunc = new Set<Transition>(); // Will contain only necessary transitions
  // The symbols each state still needs a transition for
  const _paths = new Map([..._states].map((state) => [state, new Set(_alph.sigma)]));
  const symbols = new Set<string>();
  for (const symbol of _alph.sigma) symbols.add(symbol);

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

    // Map transition to a path and remove on match
    const pathStateVals = _paths.get(_t.origin);
    if (_t.input !== EMPTY_SYMBOL && symbols.has(_t.input)) {
      if (pathStateVals?.has(_t.input)) {
        newTFunc.add(_t);
        pathStateVals.delete(_t.input);
        if (pathStateVals.size === 0) {
          _paths.delete(_t.origin);
        }
      } else {
        throw new Error(ErrorCode.DUPLICATE_TRANSITION_OBJECT);
      }
    } else {
      throw new Error(ErrorCode.INVALID_INPUT_CHAR);
    }
  }

  if (_paths.size > 0) {
    console.error("Not all FSA paths have a transition specified:");
    for (const [key, val] of _paths) {
      console.error("State %s on input(s): %s", key.name, [...val].join(" "));
    }
    throw new Error(ErrorCode.MISSING_REQUIRED_TRANSITION);
  }

  return newTFunc;
}

export interface TransitionInput {
  from: string;
  to: string;
  input: string;
}
