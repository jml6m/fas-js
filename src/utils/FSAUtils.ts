import { ErrorCode } from "../constants/errors";
import { DESTINATION_SEPARATOR, EMPTY_SYMBOL } from "../constants/symbols";
import { instanceOf, getOrDefault, toArray } from "../globals/globals";
import type { FSA } from "../interfaces/FSA";
import { State, Transition, Alphabet, NFATransition } from "../components";
import { DFA, NFA } from "../automata";
import type { TransitionInput } from "./DFAUtils";
import { NFAUtils } from "./NFAUtils";
import { requireString } from "./requireString";
import { transitionIndex, transitionsFrom } from "./TransitionIndex";

export type { TransitionInput };

/*
 * Steps an FSA on one input symbol. It is constructed with the FSA's constructor
 * function, and receiveInput picks the DFA or NFA rules from the FSA it is given.
 */
export const FSAUtils = (() => {
  /*
   * Private methods
   */
  function receiveInputDFA(dfa: InstanceType<typeof DFA>, input: string, state: State): State {
    if (!dfa.getAlphabet().sigma.includes(input)) throw new Error(ErrorCode.INVALID_INPUT_CHAR);
    if (!dfa.getStates().has(state)) throw new Error(ErrorCode.INPUT_STATE_NOT_FOUND);

    const path = transitionsFrom(transitionIndex(dfa.getTFunc()), state, input)[0];

    if (path) return path.dest;
    else throw new Error(ErrorCode.INVALID_TRANSITION_OBJECT);
  }

  function receiveInputNFA(nfa: InstanceType<typeof NFA>, input: string, state: State[]): Set<State> {
    if (!nfa.getAlphabet().sigma.includes(input)) throw new Error(ErrorCode.INVALID_INPUT_CHAR);

    // Empty transitions
    state = populateEpsilons(nfa.getTFunc(), state);

    // For ε input, return states already determined
    if (input === EMPTY_SYMBOL) return new Set<State>(state);

    // Looking at all origin states, based on input char, determine set of destination states
    const index = transitionIndex(nfa.getTFunc());
    const resultArr: State[] = [];
    for (const _s of state) {
      for (const path of transitionsFrom(index, _s, input)) resultArr.push(path.dest);
    }

    // No valid transition found, returning empty set
    if (resultArr.length === 0) return new Set<State>();

    // Empty transitions on result set
    const retSet = new Set<State>(populateEpsilons(nfa.getTFunc(), resultArr));

    return retSet;
  }

  function populateEpsilons(_tfunc: Set<Transition>, state: State[]): State[] {
    return NFAUtils.populateEpsilons(_tfunc, state);
  }

  class FSAUtils {
    _type: typeof DFA | typeof NFA;

    constructor(v: typeof DFA | typeof NFA) {
      this._type = v;
    }

    receiveInput(fsa: FSA, input: string, state: State | State[]): State | Set<State> {
      if (instanceOf(NFA, fsa)) {
        if (instanceOf(State, state)) return receiveInputNFA(fsa, input, [state]);
        else return receiveInputNFA(fsa, input, state);
      } else {
        if (Array.isArray(state)) {
          if (state.length > 1) {
            console.error("State array can only contain one state for DFAs");
            throw new Error(ErrorCode.INVALID_STATE_ARRAY);
          }
          const [only] = state;
          if (only === undefined) throw new Error(ErrorCode.INPUT_STATE_NOT_FOUND);
          return receiveInputDFA(fsa as InstanceType<typeof DFA>, input, only);
        }
        return receiveInputDFA(fsa as InstanceType<typeof DFA>, input, state);
      }
    }
  }

  return FSAUtils;
})();

// Creates a DFA from the inputs createFSA has converted
function createDFA(
  states: Map<string, State>,
  alphabet: Alphabet,
  transitions: TransitionInput[],
  start: State,
  accepts: Set<State>
): InstanceType<typeof DFA> {
  // Convert transition array to Set<Transition>
  const _tfunc = new Set<Transition>();
  for (const tr of transitions) {
    if (!tr.from || !tr.to || !tr.input) throw new Error(ErrorCode.INVALID_TRANSITION_OBJECT);
    const fromVal: State = getOrDefault(states, tr.from, null as unknown as State);
    const toVal: State = getOrDefault(states, tr.to, null as unknown as State);
    _tfunc.add(new Transition(fromVal, toVal, tr.input));
  }
  return new DFA(new Set(states.values()), alphabet, _tfunc, start, accepts);
}

// Creates an NFA from the inputs createFSA has converted
function createNFA(
  states: Map<string, State>,
  alphabet: Alphabet,
  transitions: TransitionInput[],
  start: State,
  accepts: Set<State>
): InstanceType<typeof NFA> {
  // Convert transition array to Set<NFATransition>
  const _tfunc = new Set<NFATransition>();
  for (const tr of transitions) {
    if (!tr.from || !tr.to || (!tr.input && tr.input !== EMPTY_SYMBOL))
      throw new Error(ErrorCode.INVALID_TRANSITION_OBJECT);
    const fromVal: State = getOrDefault(states, tr.from, null as unknown as State);
    const toVal: string[] = tr.to.split(DESTINATION_SEPARATOR);

    const destStates: State[] = [];
    toVal.forEach(_dest => {
      destStates.push(getOrDefault(states, _dest, null as unknown as State));
    });

    _tfunc.add(new NFATransition(fromVal, destStates, tr.input));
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
    if (!_states.has(name)) _states.set(name, new State(name));
  }

  // The automaton keeps its own copy of an alphabet array: an NFA adds
  // the empty string to its alphabet, and that must not reach the caller's array.
  if (Array.isArray(alphabet)) {
    for (const symbol of alphabet) requireString(symbol);
  }
  const _alphabet = new Alphabet(Array.isArray(alphabet) ? [...alphabet] : alphabet);
  if (typeof start !== "string") throw new TypeError(String(start));
  const _start: State = getOrDefault(_states, start, null as unknown as State);

  const _accepts = new Set<State>();
  if (typeof accepts === "string") {
    if (_states.has(accepts)) _accepts.add(getOrDefault(_states, accepts, null as unknown as State));
  } else if (Array.isArray(accepts)) {
    for (const state of accepts) {
      const name = requireString(state);
      _accepts.add(getOrDefault(_states, name, null as unknown as State));
    }
  } else {
    throw new TypeError(String(accepts));
  }

  /*
   * Determine, based on tfunc structure, whether to create a DFA or NFA
   * If the "to" field of any member of the tfunc object is comma separated, or any input
   * char is "", then create an NFA
   */
  const received: unknown = transitions;
  let transitionList: TransitionInput[];
  if (Array.isArray(received)) transitionList = received.map(requireTransition);
  else if (received !== null && typeof received === "object") transitionList = [requireTransition(received)];
  else throw new TypeError(String(received));

  for (const tr of transitionList) {
    if (tr.to.includes(DESTINATION_SEPARATOR) || tr.input === EMPTY_SYMBOL)
      return createNFA(_states, _alphabet, transitionList, _start, _accepts);
  }
  return createDFA(_states, _alphabet, transitionList, _start, _accepts);
}
