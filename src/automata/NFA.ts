import type { State, Transition } from "../components";
import { Alphabet } from "../components";
import { ErrorCode } from "../constants/errors";
import { EMPTY_SYMBOL } from "../constants/symbols";
import { FSA } from "./FSA";
import { NumberedMachine } from "./NumberedMachine";

export class NFA extends FSA {
  constructor(states: Set<State>, alphabet: Alphabet, tfunc: Set<Transition>, start: State, accepts: Set<State>) {
    const withEpsilon = new Alphabet([...new Set([...alphabet.sigma, EMPTY_SYMBOL])]);
    super(new NumberedMachine({ states, alphabet: withEpsilon, tfunc: checkTransitions(withEpsilon, tfunc), start, accepts }, "NFA"));
  }

  getType(): "NFA" {
    return "NFA";
  }
}

/** Any number of transitions for a state and a symbol, none included. The first copy of a repeated one is kept. */
function checkTransitions({ sigma }: Alphabet, tfunc: Set<Transition>): Set<Transition> {
  const symbols = new Set(sigma);
  const kept = new Set<Transition>();
  // A map makes the search for a repeat linear in the number of transitions
  const seen = new Map<State, Map<string, Set<State>>>();
  for (const transition of tfunc) {
    const { origin, input, dest } = transition;
    if (!symbols.has(input)) throw new Error(ErrorCode.INVALID_INPUT_CHAR);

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
