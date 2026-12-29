import type { DFA } from "../automata";
import { NFA } from "../automata";
import { tableOf } from "../automata/DFA";
import type { State } from "../components/State";
import { ErrorCode } from "../constants/errors";
import { toArray } from "../globals/globals";
import { dfaDestination, nfaDestinations, resolveState, resolveStates, workspaceFor } from "../utils/TransitionLookup";
import { simulateDFA } from "./DFASimulators";
import { simulateNFA } from "./NFASimulators";

/*
 * Running a machine, whichever kind it is. The simulators of each kind are in `DFASimulators.ts` and
 * `NFASimulators.ts`, and a new kind is wired in here.
 */

// A DFA is in one state at a time, so a list has to hold exactly one
function onlyState(states: State | State[]): State {
  if (!Array.isArray(states)) return states;
  if (states.length > 1) {
    console.error("State array can only contain one state for DFAs");
    throw new Error(ErrorCode.INVALID_STATE_ARRAY);
  }
  const [only] = states;
  if (only === undefined) throw new Error(ErrorCode.INPUT_STATE_NOT_FOUND);
  return only;
}

/** Runs a whole word, given as its symbols. */
export function simulate(word: string[], machine: DFA, logging = false, returnEndState = false): boolean | string | string[] {
  if (machine instanceof NFA) return simulateNFA(word, machine, logging, returnEndState);
  return simulateDFA(word, machine, logging, returnEndState);
}

/** Reads one symbol, from the state or states with these names. */
export function stepOnce(symbol: string, from: string | string[], machine: DFA, logging = false): string | string[] {
  if (logging) console.log("Input Processing Started");
  const table = tableOf(machine);
  const prevState = typeof from === "string" ? resolveState(table, from) : resolveStates(table, from);

  let newState: State | State[];
  if (machine instanceof NFA) newState = [...nfaDestinations(table, toArray(prevState), symbol, workspaceFor(table))];
  else newState = dfaDestination(table, onlyState(prevState), symbol);

  if (logging) console.log("%o x '%s' -> %o", JSON.stringify(prevState), symbol, JSON.stringify(newState));
  if (logging) console.log("Input Processing Ended");

  return Array.isArray(newState) ? newState.map((state) => state.name) : newState.name;
}
