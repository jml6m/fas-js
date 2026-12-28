import { DFA, NFA } from "../automata";
import { tableOf } from "../automata/DFA";
import { State } from "../components/State";
import { ErrorCode } from "../constants/errors";
import { instanceOf, toArray, toSymbols } from "../globals/globals";
import type { FSA } from "../interfaces/FSA";
import { requireString } from "../utils/requireString";
import { dfaDestination, nfaDestinations, resolveState, resolveStates, workspaceFor } from "../utils/TransitionLookup";
import { simulateDFA } from "./DFASimulators";
import { simulateNFA } from "./NFASimulators";

function requireAutomaton(fsa: unknown): InstanceType<typeof DFA> {
  if (instanceOf(NFA, fsa) || instanceOf(DFA, fsa)) return fsa;
  throw new TypeError(String(fsa));
}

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

/**
 * Public simulation entrypoints. Kind-specific `simulate*` implementations live in
 * `DFASimulators.ts` / `NFASimulators.ts` (locked). This file is an open dispatch
 * index for `simulateFSA` / `stepOnceFSA` — new automaton kinds wire in here.
 */
export function simulateFSA(w: string | string[], fsa: FSA, logging = false, returnEndState = false): boolean | string | string[] {
  const machine = requireAutomaton(fsa);
  if (typeof w !== "string" && !Array.isArray(w)) {
    if (logging) console.error("Input w was invalid type: %O", w);
    throw new TypeError(String(w));
  }
  if (Array.isArray(w)) {
    for (const symbol of w) requireString(symbol);
  }
  // A string is split into its symbols here, so the simulators only ever see an array
  const symbols = toSymbols(w);

  if (instanceOf(NFA, machine)) {
    return simulateNFA(symbols, machine, logging, returnEndState);
  } else {
    return simulateDFA(symbols, machine, logging, returnEndState);
  }
}

export function stepOnceFSA(w: string, qin: string | string[], fsa: FSA, logging = false): string | string[] {
  if (typeof w !== "string") {
    if (logging) console.error("Input w was invalid type: %O", w);
    throw new TypeError(String(w));
  }
  const machine = requireAutomaton(fsa);
  if (typeof qin !== "string" && !Array.isArray(qin)) {
    if (logging) console.error("Input state was invalid type: %O", qin);
    throw new TypeError(String(qin));
  }
  const names = Array.isArray(qin) ? qin.map(requireString) : qin;

  // Step once
  if (logging) console.log("Input Processing Started");
  const table = tableOf(machine);
  const prevState = typeof names === "string" ? resolveState(table, names) : resolveStates(table, names);

  let newState: State | State[];
  if (instanceOf(NFA, machine)) newState = [...nfaDestinations(table, toArray(prevState), w, workspaceFor(table))];
  else newState = dfaDestination(table, onlyState(prevState), w);

  if (logging) console.log("%o x '%s' -> %o", JSON.stringify(prevState), w, JSON.stringify(newState));
  if (logging) console.log("Input Processing Ended");

  if (instanceOf(State, newState)) return newState.name;
  else {
    const retArray: string[] = [];
    for (const _s of newState) {
      retArray.push(_s.name);
    }
    return retArray;
  }
}
