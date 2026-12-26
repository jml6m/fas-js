import type { Alphabet, State, Transition } from "../components";
import { ErrorCode } from "../constants/errors";
import { EMPTY_SYMBOL } from "../constants/symbols";
import { getOrDefault } from "../globals/globals";

// Every state with every symbol, each of which needs one transition
function createPaths(_states: Set<State>, _alph: Alphabet): Map<State, Set<string>> {
  const _paths = new Map<State, Set<string>>();
  for (const state of _states) {
    for (const char of _alph.sigma) {
      const pathStateVals: Set<string> = getOrDefault(_paths, state, new Set());
      if (_paths.has(state)) pathStateVals.add(char);
      else _paths.set(state, new Set([char]));
    }
  }

  return _paths;
}

/*
 * Transition function should only contain states in Q, and one transition should exist
 * for each combination of Q x Σ
 */
export function validateDFATransitions(_states: Set<State>, _tfunc: Set<Transition>, _alph: Alphabet): Set<Transition> {
  const newTFunc = new Set<Transition>(); // Will contain only necessary transitions
  const _paths = createPaths(_states, _alph);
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

    const pathStateVals: Set<string> = getOrDefault(_paths, _t.origin, new Set());

    // Map transition to a path and remove on match
    if (_t.input !== EMPTY_SYMBOL && symbols.has(_t.input)) {
      if (_paths.has(_t.origin) && pathStateVals.has(_t.input)) {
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
