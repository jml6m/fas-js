import type { Alphabet, State, Transition } from "../components";
import { formatDot, toDot } from "../utils/Digraph";
import type { NumberedMachine } from "./NumberedMachine";

// Set inside the class, the only place that can use the private fields
let ownMachine: (fsa: FSA) => NumberedMachine;
let markCreated: (fsa: FSA) => void;
let isMarked: (value: object) => boolean;

/** A finite state automaton as a caller sees it. `DFA` and `NFA` check their transitions and build the machine it holds. */
export abstract class FSA {
  readonly #machine: NumberedMachine;
  #created = false;

  static {
    ownMachine = (fsa): NumberedMachine => fsa.#machine;
    markCreated = (fsa): void => {
      fsa.#created = true;
    };
    isMarked = (value): boolean => #created in value && value.#created;
  }

  protected constructor(machine: NumberedMachine) {
    this.#machine = machine;
    Object.freeze(this); // a caller cannot replace a method with an own property
  }

  /*
   * Getters
   */
  /** Q */
  getStates(): Set<State> {
    return new Set(this.#machine.states);
  }
  /** Σ */
  getAlphabet(): Alphabet {
    return this.#machine.alphabet;
  }
  /** δ */
  getTFunc(): Set<Transition> {
    return this.#machine.transitions();
  }
  /** q0 */
  getStartState(): State {
    return this.#machine.stateAt(this.#machine.start);
  }
  /** F */
  getAcceptStates(): Set<State> {
    return new Set(this.#machine.statesAt(this.#machine.accepts));
  }

  abstract getType(): string;

  generateDigraph(): string {
    return formatDot(toDot(this.getStates(), this.getTFunc(), this.getStartState(), this.getAcceptStates()));
  }
}

/** The machine an FSA holds, for the library's own code only: a caller could change the arrays. */
export function machineOf(fsa: FSA): NumberedMachine {
  return ownMachine(fsa);
}

/** Marks a machine as one that createFSA returns. Its class alone does not tell: a caller can get to that, and make a machine with it. */
export function asCreated(fsa: FSA): FSA {
  markCreated(fsa);
  return fsa;
}

export function isCreated(value: unknown): value is FSA {
  return typeof value === "object" && value !== null && isMarked(value);
}
