import type { Alphabet, State, Transition } from "../components";
import { validateDFATransitions } from "../utils/DFAUtils";
import { FSA } from "./FSA";

export class DFA extends FSA {
  constructor(states: Set<State>, alphabet: Alphabet, tfunc: Set<Transition>, start: State, accepts: Set<State>) {
    super(states, alphabet, tfunc, start, accepts, validateDFATransitions);
  }

  getType(): "DFA" {
    return "DFA";
  }
}
