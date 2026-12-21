import type { FSA } from "../interfaces/FSA";
import { State } from "../components/State";
import { DFA, NFA } from "../automata";
import { FSAUtils } from "../utils";
import { ErrorCode } from "../constants/errors";
import { ownStates } from "../automata/owned";
import { instanceOf, toSymbols } from "../globals/globals";
import { requireString } from "../utils/requireString";
import { simulateDFA } from "./DFASimulators";
import { simulateNFA } from "./NFASimulators";

function requireAutomaton(fsa: unknown): InstanceType<typeof DFA> {
  if (instanceOf(NFA, fsa) || instanceOf(DFA, fsa)) return fsa;
  throw new TypeError(String(fsa));
}

/**
 * Public simulation entrypoints. Kind-specific `simulate*` implementations live in
 * `DFASimulators.ts` / `NFASimulators.ts` (locked). This file is an open dispatch
 * index for `simulateFSA` / `stepOnceFSA` — new automaton kinds wire in here.
 */
export function simulateFSA(
  w: string | string[],
  fsa: FSA,
  logging = false,
  returnEndState = false
): boolean | string | string[] {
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
    return simulateNFA(symbols, machine, new FSAUtils(NFA), logging, returnEndState);
  } else {
    return simulateDFA(symbols, machine, new FSAUtils(DFA), logging, returnEndState);
  }
}

export function stepOnceFSA(
  w: string,
  qin: string | string[],
  fsa: FSA,
  logging = false
): string | string[] {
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
  let prevState: State | State[] = [];
  if (typeof names === "string") {
    for (const state of ownStates(machine).values()) {
      if (names === state.name) prevState = state;
    }
    if (Array.isArray(prevState) && prevState.length === 0)
      throw new Error(ErrorCode.INVALID_STATE_NAME);
  } else {
    prevState = [];
    const wanted = new Set(names);
    for (const state of ownStates(machine).values()) {
      if (wanted.has(state.name)) prevState.push(state);
    }
    if (prevState.length !== names.length) {
      throw new Error(ErrorCode.INVALID_STATE_NAME);
    }
  }

  let newState: State | State[];
  if (instanceOf(NFA, machine)) newState = [...(new FSAUtils(NFA).receiveInput(machine, w, prevState) as Set<State>)];
  else newState = new FSAUtils(DFA).receiveInput(machine, w, prevState) as State;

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
