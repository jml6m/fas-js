import { DFAUtils } from "./DFAUtils";
import type { State, Transition, Alphabet } from "../components";
import { ErrorCode } from "../constants/errors";
import { EMPTY_SYMBOL } from "../constants/symbols";

export class NFAUtils extends DFAUtils {
  // NFA inheritly allows for ε (empty string) transition if specified
  static isValidInputChar(input: string, symbols: ReadonlySet<string>): boolean {
    return symbols.has(input) || input === EMPTY_SYMBOL;
  }

  // Validate tfunc according to NFA rules
  static validateTFunc(
    _states: Set<State>,
    _paths: Map<State, Set<string>>,
    _tfunc: Set<Transition>,
    _alph: Alphabet
  ): Set<Transition> {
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

      // Map transition to a path and remove on match
      if (_paths.has(_t.origin)) {
        if (this.isValidInputChar(_t.input, symbols)) {
          newTFunc.add(_t);
        } else {
          throw new Error(ErrorCode.INVALID_INPUT_CHAR);
        }
      }
    }

    return newTFunc;
  }
}
