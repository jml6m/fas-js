import { DFA } from "./DFA";
import { EMPTY_SYMBOL } from "../constants/symbols";
import { Alphabet, Transition } from "../components";
import type { State, NFATransition } from "../components";
import { NFAUtils } from "../utils/NFAUtils";
import { compile } from "../utils/TransitionLookup";

export class NFA extends DFA {
  constructor(
    states: Set<State>,
    alphabet: Alphabet,
    tfunc: Set<NFATransition>,
    start: State,
    accepts: Set<State> | Record<string, never>
  ) {
    // ε is added to this automaton's own alphabet, not the caller's.
    const symbols = [...alphabet.sigma];
    if (!symbols.includes(EMPTY_SYMBOL)) symbols.push(EMPTY_SYMBOL);
    const ownAlphabet = new Alphabet(symbols);

    // If NFATransition has multiple dest states, break them up into separate Transitions
    const expandedTfunc = new Set<Transition>();
    for (const _t of tfunc) {
      _t.dest.forEach(_dest => {
        expandedTfunc.add(new Transition(_t.origin, _dest, _t.input));
      });
    }

    super(states, ownAlphabet, expandedTfunc, start, accepts, NFAUtils);
    compile(this);
  }

  getType(): string {
    return "NFA";
  }
}