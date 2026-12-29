import type { Alphabet, State, Transition } from "../components";
import { validateDFATransitions } from "../utils/DFAUtils";
import { Automaton } from "./Automaton";

export class DFA extends Automaton {
  constructor(states: Set<State>, alphabet: Alphabet, tfunc: Set<Transition>, start: State, accepts: Set<State>) {
    super(states, alphabet, tfunc, start, accepts, validateDFATransitions);
  }

  getType(): "DFA" {
    return "DFA";
  }
}
