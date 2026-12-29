import type { EdgeTable } from "./EdgeTable";
import { at } from "./EdgeTable";

/** The state a DFA goes to when it reads this symbol. ε reads nothing. */
export function nextState({ symbolCount, destinations }: EdgeTable, state: number, symbol: number): number {
  return symbol === symbolCount ? state : at(destinations, state * symbolCount + symbol);
}

/** The states an NFA is in while it reads a word. Every state that ε leads to is always one of them. */
export class NfaRun {
  readonly #edges: EdgeTable;
  // The round in which each state was last reached, so a new round clears nothing. An ordinary array only holds the
  // states it was given: with a typed array, one step would take longer the more states the machine has.
  readonly #reachedIn: number[] = [];
  #round = 0;
  #states: number[] = [];

  constructor(edges: EdgeTable) {
    this.#edges = edges;
  }

  /** Starts in these states. */
  enter(states: Iterable<number>): void {
    this.#startRound();
    for (const state of states) this.#reach(state);
    this.#followEpsilon();
  }

  /** Reads one symbol. ε reads nothing. */
  read(symbol: number): void {
    if (symbol === this.#edges.symbolCount) return;
    const from = this.#states;
    this.#startRound();
    for (const state of from) this.#follow(state, symbol);
    this.#followEpsilon();
  }

  has(state: number): boolean {
    return this.#reachedIn[state] === this.#round;
  }

  /** From the lowest number to the highest. */
  states(): number[] {
    return [...this.#states].sort((left, right) => left - right);
  }

  #startRound(): void {
    this.#round++;
    this.#states = [];
  }

  #reach(state: number): void {
    if (this.has(state)) return;
    this.#reachedIn[state] = this.#round;
    this.#states.push(state);
  }

  // The loop also visits the states that are added while it runs
  #followEpsilon(): void {
    for (const state of this.#states) this.#follow(state, this.#edges.symbolCount);
  }

  #follow(state: number, symbol: number): void {
    const { destinations, edgeStart, edgeSymbol } = this.#edges;
    const end = at(edgeStart, state + 1);
    for (let edge = firstEdge(this.#edges, state, symbol); edge < end && at(edgeSymbol, edge) === symbol; edge++) this.#reach(at(destinations, edge));
  }
}

// A binary search for the first edge of this state on this symbol, or on a later one when it has none
function firstEdge({ edgeStart, edgeSymbol }: EdgeTable, state: number, symbol: number): number {
  let low = at(edgeStart, state);
  let high = at(edgeStart, state + 1);
  while (low < high) {
    const middle = low + ((high - low) >> 1);
    if (at(edgeSymbol, middle) < symbol) low = middle + 1;
    else high = middle;
  }
  return low;
}
