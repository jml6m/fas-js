import type { Automaton } from "../automata";
import { NFA, numbersOf } from "../automata";
import { simulateDFA, stepOnceDFA } from "./DFASimulators";
import { simulateNFA, stepOnceNFA } from "./NFASimulators";

/*
 * Running an automaton, whichever kind it is. The simulators of each kind are in `DFASimulators.ts` and
 * `NFASimulators.ts`, and a new kind is wired in here.
 */

/** Runs a whole word, given as its symbols. */
export function simulate(word: string[], automaton: Automaton, logging = false, returnEndState = false): boolean | string | string[] {
  const machine = numbersOf(automaton);
  if (automaton instanceof NFA) return simulateNFA(word, machine, logging, returnEndState);
  return simulateDFA(word, machine, logging, returnEndState);
}

/** Reads one symbol, from the state or states with these names. */
export function stepOnce(symbol: string, from: string | string[], automaton: Automaton, logging = false): string | string[] {
  const machine = numbersOf(automaton);
  if (automaton instanceof NFA) return stepOnceNFA(symbol, from, machine, logging);
  return stepOnceDFA(symbol, from, machine, logging);
}
