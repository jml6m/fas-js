import type { State, Transition } from "../components";
import { Alphabet } from "../components";
import { ErrorCode } from "../constants/errors";
import { checkStateDuplicates, isSubsetOf } from "../globals/globals";
import type { FSA } from "../interfaces/FSA";
import { validateDFATransitions } from "../utils/DFAUtils";
import { toDot } from "../utils/Digraph";
import type { TransitionTable } from "../utils/TransitionTable";
import { buildTable, transitionsOf } from "../utils/TransitionTable";

// Set inside the class, the only place that can read the private field. It returns undefined for a machine
// that another loaded copy of fas-js made, for example when a program has two versions installed.
let ownTable: (machine: FSA) => TransitionTable | undefined;

export class DFA implements FSA {
  // Primary FSA attributes
  readonly #alphabet: Alphabet;
  readonly #delta: TransitionTable; // Q and δ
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
    // The start state is one of the objects in the state set, so #seal() freezes it with them, and
    // getAcceptStates().has(getStartState()) finds a start state that is also an accept state.
    this.#start = start;
    if (!isSubsetOf(accepts, ownStateSet)) throw new Error(ErrorCode.ACCEPTS_NOT_SUBSET);
    this.#accepts = new Set(accepts);

    // TFunc validations
    // This is complete for an NFA too: it adds ε to the alphabet and splits its transitions before it
    // calls super(), and getType() already answers "NFA" here.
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
 * The table of a machine, for the library's own code: a caller could change the arrays. For a machine
 * that another loaded copy of fas-js made, each call builds the table from the getters.
 */
export function tableOf(machine: FSA): TransitionTable {
  return ownTable(machine) ?? buildTable(machine, machine.getStates(), machine.getAlphabet(), machine.getTFunc());
}
