import type { State, Transition } from "../components";
import { Alphabet } from "../components";
import { ErrorCode } from "../constants/errors";
import { checkStateDuplicates, isSubsetOf } from "../globals/globals";
import { toDot } from "../utils/Digraph";
import type { NumberedMachine } from "../utils/NumberedMachine";
import { numberMachine, stateAt, statesAt, transitionsOf } from "../utils/NumberedMachine";

// Set inside the class, the only place that can read the private field
let ownNumbers: (fsa: FSA) => NumberedMachine;

/** A finite state automaton: the 5-tuple, and what every kind shares. A kind adds the rules for its transitions. */
export abstract class FSA {
  readonly #alphabet: Alphabet;
  readonly #numbers: NumberedMachine; // Q, δ, q0 and F

  static {
    ownNumbers = (fsa): NumberedMachine => fsa.#numbers;
  }

  protected constructor(
    states: Set<State>,
    alphabet: Alphabet,
    tfunc: Set<Transition>,
    start: State,
    accepts: Set<State>,
    validateTransitions: (states: Set<State>, tfunc: Set<Transition>, alphabet: Alphabet) => Set<Transition>
  ) {
    // The automaton keeps its own collections. The caller's sets and alphabet stay as they were.
    const ownStateSet = new Set(states);
    if (checkStateDuplicates(ownStateSet)) throw new Error(ErrorCode.DUPLICATE_STATE_NAMES);

    this.#alphabet = new Alphabet([...alphabet.sigma]);

    // Start/Accept validations
    if (!ownStateSet.has(start)) throw new Error(ErrorCode.START_STATE_NOT_FOUND);
    if (!isSubsetOf(accepts, ownStateSet)) throw new Error(ErrorCode.ACCEPTS_NOT_SUBSET);

    // TFunc validations
    const ownTfunc = validateTransitions(ownStateSet, tfunc, this.#alphabet);
    this.#numbers = numberMachine({ states: ownStateSet, alphabet: this.#alphabet, tfunc: ownTfunc, start, accepts }, this.getType() === "NFA");
    this.#seal();
  }

  // The parts a caller can reach are frozen. Assigning to one cannot change the machine.
  #seal(): void {
    for (const state of this.#numbers.states) Object.freeze(state);
    Object.freeze(this.#alphabet.sigma);
    Object.freeze(this.#alphabet);
    // The instance too, so a caller cannot replace a method with an own property.
    Object.freeze(this);
  }

  /*
   * Getters
   */
  /** Q */
  getStates(): Set<State> {
    return new Set(this.#numbers.states);
  }
  /** Σ */
  getAlphabet(): Alphabet {
    return this.#alphabet;
  }
  /** δ */
  getTFunc(): Set<Transition> {
    return transitionsOf(this.#numbers);
  }
  /** q0 */
  getStartState(): State {
    return stateAt(this.#numbers, this.#numbers.start);
  }
  /** F */
  getAcceptStates(): Set<State> {
    return new Set(statesAt(this.#numbers, this.#numbers.accepts));
  }

  // The constructor calls this too, so it can't depend on a field of the subclass
  abstract getType(): string;

  generateDigraph(): string {
    return toDot(this.getStates(), this.getTFunc(), this.getStartState(), this.getAcceptStates());
  }
}

/** An FSA as numbers, for the library's own code only: a caller could change the arrays. */
export function numbersOf(fsa: FSA): NumberedMachine {
  return ownNumbers(fsa);
}
