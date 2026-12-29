import type { State } from "../components";
import { Alphabet, Transition } from "../components";
import { ErrorCode } from "../constants/errors";
import { EMPTY_SYMBOL } from "../constants/symbols";
import type { DeclaredEdges, EdgeTable } from "../core/EdgeTable";
import { dfaTable, forEachEdge, nfaTable } from "../core/EdgeTable";

interface MachineParts {
  states: ReadonlySet<State>;
  alphabet: Alphabet;
  tfunc: ReadonlySet<Transition>;
  start: State;
  accepts: ReadonlySet<State>;
}

/**
 * The 5-tuple of one machine as numbers, and what the numbers stand for. The number of a state or a symbol is its
 * place in the declaration. The methods translate between the two, and no other code does.
 */
export class NumberedMachine {
  readonly states: readonly State[]; // Q
  readonly alphabet: Alphabet; // Σ
  readonly edges: EdgeTable; // δ
  readonly start: number; // q0
  readonly accepts: ReadonlySet<number>; // F
  readonly #numberByName: ReadonlyMap<string, number>;
  readonly #numberBySymbol: ReadonlyMap<string, number>; // without ε

  /** Every state in the parts is one of `states`. A transition that reads a symbol outside the alphabet is refused. */
  constructor({ states, alphabet, tfunc, start, accepts }: MachineParts, type: "DFA" | "NFA") {
    this.states = [...states];
    this.alphabet = new Alphabet([...alphabet.sigma]); // the caller's alphabet stays as it was
    this.#numberByName = new Map(this.states.map((state, number) => [state.name, number]));
    this.#numberBySymbol = new Map(alphabet.sigma.filter((symbol) => symbol !== EMPTY_SYMBOL).map((symbol, number) => [symbol, number]));

    this.edges = this.#pickTable(this.#numberEdges(tfunc), type);
    this.start = this.stateNumber(start.name);
    this.accepts = new Set([...accepts].map((state) => this.stateNumber(state.name)));
    this.#freeze();
  }

  #numberEdges(tfunc: ReadonlySet<Transition>): DeclaredEdges {
    const origins = new Uint32Array(tfunc.size);
    const symbols = new Uint32Array(tfunc.size);
    const destinations = new Uint32Array(tfunc.size);
    let place = 0;
    for (const { origin, input, dest } of tfunc) {
      origins[place] = this.stateNumber(origin.name);
      symbols[place] = this.symbolNumber(input);
      destinations[place++] = this.stateNumber(dest.name);
    }
    return { origins, symbols, destinations };
  }

  #pickTable(declared: DeclaredEdges, type: "DFA" | "NFA"): EdgeTable {
    const symbolCount = this.#numberBySymbol.size;
    return type === "NFA" ? nfaTable(declared, this.states.length, symbolCount) : dfaTable(declared, symbolCount);
  }

  // The parts a caller can reach through the getters of FSA. Assigning to one cannot change the machine.
  #freeze(): void {
    for (const state of this.states) Object.freeze(state);
    Object.freeze(this.alphabet.sigma);
    Object.freeze(this.alphabet);
  }

  stateNumber(name: string): number {
    const number = this.#numberByName.get(name);
    if (number === undefined) throw new Error(ErrorCode.INVALID_STATE_NAME);
    return number;
  }

  /** From the lowest number to the highest. A name may be given only once. */
  stateNumbers(names: readonly string[]): number[] {
    const numbers = new Set(names.map((name) => this.stateNumber(name)));
    if (numbers.size < names.length) throw new Error(ErrorCode.INVALID_STATE_NAME);
    return [...numbers].sort((left, right) => left - right);
  }

  symbolNumber(symbol: string): number {
    const number = symbol === EMPTY_SYMBOL ? this.#numberBySymbol.size : this.#numberBySymbol.get(symbol);
    if (number === undefined) throw new Error(ErrorCode.INVALID_INPUT_CHAR);
    return number;
  }

  stateAt(number: number): State {
    const state = this.states[number];
    if (state === undefined) throw new RangeError("state number");
    return state;
  }

  statesAt(numbers: Iterable<number>): State[] {
    return Array.from(numbers, (number) => this.stateAt(number));
  }

  /** δ in the order it was declared. The transitions are new and frozen, and their states are the machine's own. */
  transitions(): Set<Transition> {
    const inputs = [...this.#numberBySymbol.keys()]; // the number of ε is the next one, and has no entry
    const declared = new Array<Transition>(this.edges.order.length);
    forEachEdge(this.edges, (origin, symbol, destination, place) => {
      declared[place] = Object.freeze(new Transition(this.stateAt(origin), this.stateAt(destination), inputs[symbol] ?? EMPTY_SYMBOL));
    });
    return new Set(declared);
  }
}
