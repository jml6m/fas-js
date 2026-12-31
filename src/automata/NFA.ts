import type { State, Transition } from "../components";
import { Alphabet } from "../components";
import { EMPTY_SYMBOL } from "../constants/symbols";
import { hideClass } from "../utils/hideClass";
import { FSA } from "./FSA";
import { NumberedMachine } from "./NumberedMachine";

export class NFA extends FSA {
  static {
    hideClass(this);
  }

  constructor(states: Set<State>, alphabet: Alphabet, tfunc: Set<Transition>, start: State, accepts: Set<State>) {
    const withEpsilon = new Alphabet([...new Set([...alphabet.sigma, EMPTY_SYMBOL])]);
    super(new NumberedMachine({ states, alphabet: withEpsilon, tfunc: withoutRepeats(tfunc), start, accepts }, "NFA"));
  }

  getType(): "NFA" {
    return "NFA";
  }
}

/** An NFA may have any number of transitions for a state and a symbol, also none. Of a repeated one, the first is kept. */
function withoutRepeats(tfunc: Set<Transition>): Set<Transition> {
  const kept = new Set<Transition>();
  // A map makes the search for a repeat linear in the number of transitions
  const seen = new Map<State, Map<string, Set<State>>>();
  for (const transition of tfunc) {
    const { origin, input, dest } = transition;
    let byInput = seen.get(origin);
    if (byInput === undefined) {
      byInput = new Map();
      seen.set(origin, byInput);
    }
    let dests = byInput.get(input);
    if (dests === undefined) {
      dests = new Set();
      byInput.set(input, dests);
    }
    if (dests.has(dest)) continue;
    dests.add(dest);
    kept.add(transition);
  }
  return kept;
}
