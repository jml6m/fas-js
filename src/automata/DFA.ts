import type { State, Transition } from "../components";
import { Alphabet } from "../components";
import { ErrorCode } from "../constants/errors";
import { checkStateDuplicates, isSubsetOf } from "../globals/globals";
import type { FSA } from "../interfaces/FSA";
import { validateDFATransitions } from "../utils/DFAUtils";
import { toDot } from "../utils/Digraph";
import type { TransitionTable } from "../utils/TransitionTable";
import { buildTable, transitionsOf } from "../utils/TransitionTable";

// Set inside the class, the only place that can read the private field
let ownTable: (machine: FSA) => TransitionTable | undefined;

export class DFA implements FSA {
  // Primary FSA attributes
  readonly #alphabet: Alphabet;
  readonly #delta: TransitionTable; // Q and δ. Nothing else keeps the states or the transitions.
  readonly #start: State;
  readonly #accepts: Set<State>;

  static {
    ownTable = (machine): TransitionTable | undefined => (#delta in machine ? machine.#delta : undefined);
  }

  constructor(
    states: Set<State>,
    alphabet: Alphabet,
    tfunc: Set<Transition>,
    start: State,
    accepts: Set<State>,
    validateTransitions: typeof validateDFATransitions = validateDFATransitions // a subclass passes its own
  ) {
    // The automaton keeps its own collections. The caller's sets and alphabet stay as they were.
    const ownStateSet = new Set(states);
    if (checkStateDuplicates(ownStateSet)) throw new Error(ErrorCode.DUPLICATE_STATE_NAMES);

    this.#alphabet = new Alphabet([...alphabet.sigma]);

    // Start/Accept validations
    if (!ownStateSet.has(start)) throw new Error(ErrorCode.START_STATE_NOT_FOUND);
    // The start state is the same object the membership check found in the state set. Sealing
    // freezes every state in that set, so this object is frozen with them. getStartState returns
    // it, so a start state that is also an accept state is found by
    // getAcceptStates().has(getStartState()).
    this.#start = start;
    if (!isSubsetOf(accepts, ownStateSet)) throw new Error(ErrorCode.ACCEPTS_NOT_SUBSET);
    this.#accepts = new Set(accepts);

    // TFunc validations
    // A subclass finishes its alphabet and transitions before super, so this sees the finished machine.
    this.#delta = buildTable(this, ownStateSet, this.#alphabet, validateTransitions(ownStateSet, tfunc, this.#alphabet));
    this.#seal();
  }

  // The parts a caller can reach are frozen. Assigning to one cannot change the machine.
  #seal(): void {
    for (const state of this.#delta.states) Object.freeze(state);
    Object.freeze(this.#alphabet.sigma);
    Object.freeze(this.#alphabet);
    // The instance too, so a caller cannot replace a method with an own property.
    Object.freeze(this);
  }

  /*
   * Getters
   */
  getStates(): Set<State> {
    return new Set(this.#delta.states);
  }
  getAlphabet(): Alphabet {
    return this.#alphabet;
  }
  getTFunc(): Set<Transition> {
    return transitionsOf(this.#delta);
  }
  getStartState(): State {
    return this.#start;
  }
  getAcceptStates(): Set<State> {
    return new Set(this.#accepts);
  }
  getType(): string {
    return "DFA";
  }

  generateDigraph(): string {
    return toDot(this.getStates(), this.getTFunc(), this.#start, this.#accepts);
  }
}

/**
 * The table of a machine. Reading it is for the library's own code: a caller could change the arrays.
 * Another loaded copy of the library keeps its tables to itself, so for its machine the table is built
 * from the getters and kept by nobody. Ask once per call, not once per symbol.
 */
export function tableOf(machine: FSA): TransitionTable {
  return ownTable(machine) ?? buildTable(machine, machine.getStates(), machine.getAlphabet(), machine.getTFunc());
}
