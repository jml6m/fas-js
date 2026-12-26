import { DFA, NFA } from "../automata";
import { Alphabet, NFATransition, State, Transition } from "../components";
import { ErrorCode } from "../constants/errors";
import { DESTINATION_SEPARATOR, EMPTY_SYMBOL } from "../constants/symbols";
import { toArray } from "../globals/globals";
import type { FSA } from "../interfaces/FSA";
import type { TransitionInput } from "./DFAUtils";
import { requireString } from "./requireString";

// The state with this name, or the given error when the machine has none
function findState(states: ReadonlyMap<string, State>, name: string, missing: string): State {
  const state = states.get(name);
  if (state === undefined) throw new Error(missing);
  return state;
}

// Creates a DFA from the inputs createFSA has converted
function createDFA(states: Map<string, State>, alphabet: Alphabet, transitions: TransitionInput[], start: State, accepts: Set<State>): InstanceType<typeof DFA> {
  // Convert transition array to Set<Transition>
  const _tfunc = new Set<Transition>();
  for (const tr of transitions) {
    const origin = findState(states, tr.from, ErrorCode.ORIGIN_STATE_NOT_FOUND);
    const dest = findState(states, tr.to, ErrorCode.DEST_STATE_NOT_FOUND);
    _tfunc.add(new Transition(origin, dest, tr.input));
  }
  return new DFA(new Set(states.values()), alphabet, _tfunc, start, accepts);
}

// Creates an NFA from the inputs createFSA has converted
function createNFA(states: Map<string, State>, alphabet: Alphabet, transitions: TransitionInput[], start: State, accepts: Set<State>): InstanceType<typeof NFA> {
  // Convert transition array to Set<NFATransition>
  const _tfunc = new Set<NFATransition>();
  for (const tr of transitions) {
    const origin = findState(states, tr.from, ErrorCode.ORIGIN_STATE_NOT_FOUND);
    const dests = tr.to.split(DESTINATION_SEPARATOR).map((name) => findState(states, name, ErrorCode.DEST_STATE_NOT_FOUND));
    _tfunc.add(new NFATransition(origin, dests, tr.input));
  }
  return new NFA(new Set(states.values()), alphabet, _tfunc, start, accepts);
}

// A missing field is an invalid transition. A field that is present and not a string is a type error.
function requireTransition(value: unknown): TransitionInput {
  if (value === null || typeof value !== "object" || Array.isArray(value)) throw new TypeError(String(value));
  if (!("from" in value) || !("to" in value) || !("input" in value)) throw new Error(ErrorCode.INVALID_TRANSITION_OBJECT);
  return {
    from: requireString(Reflect.get(value, "from")),
    to: requireString(Reflect.get(value, "to")),
    input: requireString(Reflect.get(value, "input")),
  };
}

// Global export method for creating FSA
export function createFSA(
  states: string | string[],
  alphabet: string | string[],
  transitions: TransitionInput | TransitionInput[],
  start: string,
  accepts: string | string[]
): FSA {
  // Type check and conversion for states
  if (typeof states !== "string" && !Array.isArray(states)) throw new TypeError(String(states));
  const _states = new Map<string, State>();
  for (const state of toArray(states)) {
    const name = requireString(state);
    if (_states.has(name)) throw new Error(ErrorCode.DUPLICATE_STATE_NAMES);
    _states.set(name, new State(name));
  }

  // The automaton keeps its own copy of an alphabet array: an NFA adds
  // the empty string to its alphabet, and that must not reach the caller's array.
  if (Array.isArray(alphabet)) {
    for (const symbol of alphabet) requireString(symbol);
  }
  const _alphabet = new Alphabet(Array.isArray(alphabet) ? [...alphabet] : alphabet);
  if (typeof start !== "string") throw new TypeError(String(start));

  if (typeof accepts !== "string" && !Array.isArray(accepts)) throw new TypeError(String(accepts));
  const acceptNames = new Set<string>();
  for (const state of toArray(accepts)) {
    const name = requireString(state);
    if (acceptNames.has(name)) throw new Error(ErrorCode.DUPLICATE_STATE_NAMES);
    acceptNames.add(name);
  }

  const received: unknown = transitions;
  let transitionList: TransitionInput[];
  if (Array.isArray(received)) transitionList = received.map(requireTransition);
  else if (received !== null && typeof received === "object") transitionList = [requireTransition(received)];
  else throw new TypeError(String(received));
  if (transitionList.some((tr) => !tr.from || !tr.to)) throw new Error(ErrorCode.INVALID_TRANSITION_OBJECT);

  const _start = findState(_states, start, ErrorCode.START_STATE_NOT_FOUND);
  const _accepts = new Set([...acceptNames].map((name) => findState(_states, name, ErrorCode.ACCEPTS_NOT_SUBSET)));

  /*
   * Determine, based on tfunc structure, whether to create a DFA or NFA
   * If the "to" field of any member of the tfunc object is comma separated, or any input
   * char is "", then create an NFA
   */
  for (const tr of transitionList) {
    if (tr.to.includes(DESTINATION_SEPARATOR) || tr.input === EMPTY_SYMBOL) return createNFA(_states, _alphabet, transitionList, _start, _accepts);
  }
  return createDFA(_states, _alphabet, transitionList, _start, _accepts);
}
