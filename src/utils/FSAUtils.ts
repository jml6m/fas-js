import type { FSA } from "../automata";
import { DFA, NFA } from "../automata";
import { Alphabet, State, Transition } from "../components";
import { ErrorCode } from "../constants/errors";
import { DESTINATION_SEPARATOR, EMPTY_SYMBOL } from "../constants/symbols";

/** One transition as plain data. For an NFA, `to` may name several states. */
export interface TransitionInput {
  from: string;
  to: string;
  input: string;
}

/** A machine as plain data. Every name in it may still be wrong: buildFSA checks them. */
export interface FSADefinition {
  states: string[];
  alphabet: string[];
  transitions: TransitionInput[];
  start: string;
  accepts: string[];
}

// The state with this name, or the given error when the machine has none
function findState(states: ReadonlyMap<string, State>, name: string, missing: string): State {
  const state = states.get(name);
  if (state === undefined) throw new Error(missing);
  return state;
}

// Creates a DFA from the inputs buildFSA has converted
function createDFA(states: Map<string, State>, alphabet: Alphabet, transitions: TransitionInput[], start: State, accepts: Set<State>): DFA {
  const _tfunc = new Set<Transition>();
  for (const tr of transitions) {
    const origin = findState(states, tr.from, ErrorCode.ORIGIN_STATE_NOT_FOUND);
    const dest = findState(states, tr.to, ErrorCode.DEST_STATE_NOT_FOUND);
    _tfunc.add(new Transition(origin, dest, tr.input));
  }
  return new DFA(new Set(states.values()), alphabet, _tfunc, start, accepts);
}

// Creates an NFA from the inputs buildFSA has converted. A transition with several destinations becomes one for each.
function createNFA(states: Map<string, State>, alphabet: Alphabet, transitions: TransitionInput[], start: State, accepts: Set<State>): NFA {
  const _tfunc = new Set<Transition>();
  for (const tr of transitions) {
    const origin = findState(states, tr.from, ErrorCode.ORIGIN_STATE_NOT_FOUND);
    const dests = tr.to.split(DESTINATION_SEPARATOR).map((name) => findState(states, name, ErrorCode.DEST_STATE_NOT_FOUND));
    for (const dest of dests) _tfunc.add(new Transition(origin, dest, tr.input));
  }
  return new NFA(new Set(states.values()), alphabet, _tfunc, start, accepts);
}

/** Builds the FSA that a definition describes, and refuses a definition that breaks a rule. */
export function buildFSA({ states: names, alphabet: symbols, transitions, start, accepts }: FSADefinition): FSA {
  const states = new Map<string, State>();
  for (const name of names) {
    if (states.has(name)) throw new Error(ErrorCode.DUPLICATE_STATE_NAMES);
    states.set(name, new State(name));
  }

  const alphabet = new Alphabet(symbols);
  if (new Set(accepts).size < accepts.length) throw new Error(ErrorCode.DUPLICATE_STATE_NAMES);
  if (transitions.some((tr) => !tr.from || !tr.to)) throw new Error(ErrorCode.INVALID_TRANSITION_OBJECT);

  const startState = findState(states, start, ErrorCode.START_STATE_NOT_FOUND);
  const acceptStates = new Set(accepts.map((name) => findState(states, name, ErrorCode.ACCEPTS_NOT_SUBSET)));

  // Several destinations, or an input that reads nothing: only an NFA has these
  const nondeterministic = transitions.some((tr) => tr.to.includes(DESTINATION_SEPARATOR) || tr.input === EMPTY_SYMBOL);
  if (nondeterministic) return createNFA(states, alphabet, transitions, startState, acceptStates);
  return createDFA(states, alphabet, transitions, startState, acceptStates);
}
