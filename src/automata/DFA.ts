import type { Alphabet, State, Transition } from "../components";
import { ErrorCode } from "../constants/errors";
import { EMPTY_SYMBOL } from "../constants/symbols";
import { hideClass } from "../utils/hideClass";
import { FSA } from "./FSA";
import { NumberedMachine } from "./NumberedMachine";

export class DFA extends FSA {
  static {
    hideClass(this);
  }

  constructor(states: Set<State>, alphabet: Alphabet, tfunc: Set<Transition>, start: State, accepts: Set<State>) {
    checkTransitions(states, alphabet, tfunc);
    super(new NumberedMachine({ states, alphabet, tfunc, start, accepts }, "DFA"));
  }

  getType(): "DFA" {
    return "DFA";
  }
}

/** Exactly one transition for each combination of Q x Σ, and none that reads ε. */
function checkTransitions(states: Set<State>, { sigma }: Alphabet, tfunc: Set<Transition>): void {
  const symbols = new Set(sigma);
  // The symbols each state still needs a transition for
  const missing = new Map([...states].map((state) => [state, new Set(sigma)]));
  for (const { origin, input } of tfunc) {
    if (input === EMPTY_SYMBOL || !symbols.has(input)) throw new Error(ErrorCode.INVALID_INPUT_CHAR);
    if (!missing.get(origin)?.delete(input)) throw new Error(ErrorCode.DUPLICATE_TRANSITION_OBJECT);
  }

  const incomplete = [...missing].filter(([, inputs]) => inputs.size > 0);
  if (incomplete.length === 0) return;
  console.error("Not all FSA paths have a transition specified:");
  for (const [state, inputs] of incomplete) console.error("State %s on input(s): %s", state.name, [...inputs].join(" "));
  throw new Error(ErrorCode.MISSING_REQUIRED_TRANSITION);
}
