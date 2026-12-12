import { DFA } from "./DFA";
import { EMPTY_SYMBOL } from "../constants/symbols";
import { type State, type Alphabet, type NFATransition, Transition } from "../components";
import { NFAUtils } from "../utils/NFAUtils";

export class NFA extends DFA {
  constructor(
    states: Set<State>,
    alphabet: Alphabet,
    tfunc: Set<NFATransition>,
    start: State,
    accepts: Set<State> | Record<string, never>
  ) {
    // Implicitly add ε to alphabet
    if (!alphabet.sigma.includes(EMPTY_SYMBOL)) alphabet.sigma.push(EMPTY_SYMBOL);

    // If NFATransition has multiple dest states, break them up into separate Transitions
    const expandedTfunc: Set<Transition> = new Set<Transition>();
    for (const _t of tfunc) {
      _t.dest.forEach(_dest => {
        expandedTfunc.add(new Transition(_t.origin, _dest, _t.input));
      });
    }

    super(states, alphabet, expandedTfunc, start, accepts, NFAUtils);
  }

  getType(): string {
    return "NFA";
  }
}