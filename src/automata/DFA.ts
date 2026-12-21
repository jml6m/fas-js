import type { FSA } from "../interfaces/FSA";
import { Alphabet } from "../components";
import type { State, Transition } from "../components";
import { ErrorCode } from "../constants/errors";
import { checkStateDuplicates, isSubsetOf } from "../globals/globals";
import { DFAUtils } from "../utils/DFAUtils";
import { toDot } from "../utils/Digraph";
import { keepOwned } from "./owned";
import { compile } from "../utils/TransitionLookup";

export class DFA implements FSA {
  // Primary FSA attributes
  readonly #states: Set<State>;
  readonly #alphabet: Alphabet;
  readonly #tfunc: Set<Transition>;
  readonly #start: State;
  readonly #accepts: Set<State>;

  // Intermediary attributes used in constructor
  readonly #paths: Map<State, Set<string>>; // States mapped to each member of Σ, will be empty after constructor returns
  readonly #utils: typeof DFAUtils;

  constructor(
    states: Set<State>,
    alphabet: Alphabet,
    tfunc: Set<Transition>,
    start: State,
    accepts: Set<State> | Record<string, never>,
    utils: typeof DFAUtils = DFAUtils // a subclass passes its own
  ) {
    // initialize utils
    this.#utils = utils;

    // The automaton keeps its own collections. The caller's sets and alphabet stay as they were.
    const ownStateSet = new Set(states);
    if (checkStateDuplicates(ownStateSet)) throw new Error(ErrorCode.DUPLICATE_STATE_NAMES);
    this.#states = ownStateSet;

    this.#alphabet = new Alphabet([...alphabet.sigma]);

    // Create paths map
    this.#paths = this.#utils.createPaths(this.#states, this.#alphabet);

    // Start/Accept validations
    if (!this.#states.has(start)) throw new Error(ErrorCode.START_STATE_NOT_FOUND);
    this.#start = start;
    if (Object.keys(accepts).length === 0 && accepts.constructor === Object) accepts = new Set([]); // Allow for {}
    if (!isSubsetOf(accepts as Set<State>, this.#states)) throw new Error(ErrorCode.ACCEPTS_NOT_SUBSET);
    this.#accepts = new Set(accepts as Set<State>);

    // TFunc validations
    this.#tfunc = this.#utils.validateTFunc(this.#states, this.#paths, tfunc, this.#alphabet);
    this.#seal();
    // An NFA compiles after super returns, once its own getType is the one the lookup should see.
    if (this.getType() === "DFA") compile(this);
  }

  // The parts a caller can reach are frozen. Assigning to one cannot change the machine.
  #seal(): void {
    for (const state of this.#states) Object.freeze(state);
    for (const transition of this.#tfunc) Object.freeze(transition);
    Object.freeze(this.#alphabet.sigma);
    Object.freeze(this.#alphabet);
    keepOwned(this, {
      states: this.#states,
      alphabet: this.#alphabet,
      transitions: this.#tfunc,
      start: this.#start,
      accepts: this.#accepts,
    });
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
