import type { State, Transition } from "../components";
import { Alphabet } from "../components";
import { ErrorCode } from "../constants/errors";
import { checkStateDuplicates, isSubsetOf } from "../globals/globals";
import type { FSA } from "../interfaces/FSA";
import { DFAUtils } from "../utils/DFAUtils";
import { toDot } from "../utils/Digraph";
import { compile } from "../utils/TransitionLookup";

export class DFA implements FSA {
  // Primary FSA attributes
  readonly #states: Set<State>;
  readonly #alphabet: Alphabet;
  readonly #tfunc: Set<Transition>;
  readonly #start: State;
  readonly #accepts: Set<State>;

  // Intermediary attributes used in constructor
  readonly #utils: typeof DFAUtils;

  constructor(
    states: Set<State>,
    alphabet: Alphabet,
    tfunc: Set<Transition>,
    start: State,
    accepts: Set<State>,
    utils: typeof DFAUtils = DFAUtils // a subclass passes its own
  ) {
    // initialize utils
    this.#utils = utils;

    // The automaton keeps its own collections. The caller's sets and alphabet stay as they were.
    const ownStateSet = new Set(states);
    if (checkStateDuplicates(ownStateSet)) throw new Error(ErrorCode.DUPLICATE_STATE_NAMES);
    this.#states = ownStateSet;

    this.#alphabet = new Alphabet([...alphabet.sigma]);

    // Every state and symbol, for the check below. An NFA does not thin it out, so it stays local.
    const paths = this.#utils.createPaths(this.#states, this.#alphabet);

    // Start/Accept validations
    if (!this.#states.has(start)) throw new Error(ErrorCode.START_STATE_NOT_FOUND);
    // The start state is the same object the membership check found in the state set. Sealing
    // freezes every state in that set, so this object is frozen with them. getStartState returns
    // it, so a start state that is also an accept state is found by
    // getAcceptStates().has(getStartState()).
    this.#start = start;
    if (!isSubsetOf(accepts, this.#states)) throw new Error(ErrorCode.ACCEPTS_NOT_SUBSET);
    this.#accepts = new Set(accepts);

    // TFunc validations
    this.#tfunc = this.#utils.validateTFunc(this.#states, paths, tfunc, this.#alphabet);
    this.#seal();
    // A subclass finishes its alphabet and transitions before super, so this sees the finished machine.
    compile(this);
  }

  // The parts a caller can reach are frozen. Assigning to one cannot change the machine.
  #seal(): void {
    for (const state of this.#states) Object.freeze(state);
    for (const transition of this.#tfunc) Object.freeze(transition);
    Object.freeze(this.#alphabet.sigma);
    Object.freeze(this.#alphabet);
    // The instance too, so a caller cannot replace a method with an own property.
    Object.freeze(this);
  }

  /*
   * Getters
   */
  getStates(): Set<State> {
    return new Set(this.#states);
  }
  getAlphabet(): Alphabet {
    return this.#alphabet;
  }
  getTFunc(): Set<Transition> {
    return new Set(this.#tfunc);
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
    return toDot(this.#states, this.#tfunc, this.#start, this.#accepts);
  }
}
