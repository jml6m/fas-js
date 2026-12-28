import type { Alphabet, State } from "../components";
import { Transition } from "../components/Transition";
import { EMPTY_SYMBOL } from "../constants/symbols";
import type { FSA } from "../interfaces/FSA";

/**
 * Q and δ of one machine, with every state and symbol as a number: its place in the declaration.
 *
 * A DFA has one cell per state q and symbol a, next[q * symbolCount + a], which holds the number of the
 * destination plus one, so 0 means "no edge".
 *
 * An NFA has a run of groups per state, one group per symbol that leaves it, sorted by symbol, and a run
 * of destinations per group. The ε-edges are a second run of destinations per state.
 */
export interface TransitionTable {
  readonly nfa: boolean;
  readonly states: readonly State[];
  readonly idOf: ReadonlyMap<State, number>;
  readonly byName: ReadonlyMap<string, State>;
  readonly symbols: ReadonlyMap<string, number>;
  readonly symbolCount: number;
  readonly next: Uint32Array;
  readonly groupStart: Uint32Array;
  readonly groupSymbol: Uint32Array;
  readonly edgeStart: Uint32Array;
  readonly destinations: Uint32Array;
  readonly epsStart: Uint32Array;
  readonly epsDest: Uint32Array;
  // The place of each edge in the declaration: by cell for a DFA; by destination, then by ε-destination, for an NFA
  readonly order: Uint32Array;
}

type NfaEdges = Pick<TransitionTable, "groupStart" | "groupSymbol" | "edgeStart" | "destinations" | "epsStart" | "epsDest" | "order">;

interface NumberedEdge {
  dest: number;
  place: number;
}

interface Group {
  symbol: number;
  edges: NumberedEdge[];
}

// The checker types every typed-array read as number | undefined. This is the only read.
export function at(table: Uint32Array, index: number): number {
  const value = table[index];
  if (value === undefined) throw new RangeError("transition table");
  return value;
}

// A DFA has no groups and no ε-edges. Every DFA shares these empty arrays, which nothing writes to.
const NO_EDGES = packGroups([], []);

export function buildTable(machine: Pick<FSA, "getType">, ownStates: ReadonlySet<State>, alphabet: Alphabet, tfunc: ReadonlySet<Transition>): TransitionTable {
  const states = [...ownStates];
  const idOf = new Map(states.map((state, id) => [state, id]));
  const byName = new Map(states.map((state) => [state.name, state]));
  const symbols = new Map([...new Set(alphabet.sigma)].map((symbol, id) => [symbol, id]));
  const nfa = machine.getType() === "NFA";
  const parts = { nfa, states, idOf, byName, symbols, symbolCount: symbols.size };

  if (nfa) return { ...parts, next: new Uint32Array(0), ...nfaEdges(parts, tfunc) };
  return { ...parts, ...NO_EDGES, ...dfaCells(parts, tfunc) };
}

type Numbering = Pick<TransitionTable, "states" | "idOf" | "symbols" | "symbolCount">;

// A transition with a state or a symbol the machine does not have is left out. Only a machine this copy did not build has one.
function dfaCells({ states, idOf, symbols, symbolCount }: Numbering, tfunc: ReadonlySet<Transition>): Pick<TransitionTable, "next" | "order"> {
  const next = new Uint32Array(states.length * symbolCount);
  const order = new Uint32Array(next.length);
  let place = 0;
  for (const transition of tfunc) {
    const origin = idOf.get(transition.origin);
    const dest = idOf.get(transition.dest);
    const symbol = symbols.get(transition.input);
    if (origin === undefined || dest === undefined || symbol === undefined) continue;
    const cell = origin * symbolCount + symbol;
    if (at(next, cell) !== 0) continue;
    next[cell] = dest + 1;
    order[cell] = place++;
  }
  return { next, order };
}

function nfaEdges({ states, idOf, symbols }: Numbering, tfunc: ReadonlySet<Transition>): NfaEdges {
  const groups = states.map((): Group[] => []);
  const epsilon = states.map((): NumberedEdge[] => []);
  let place = 0;
  for (const transition of tfunc) {
    const origin = idOf.get(transition.origin);
    const dest = idOf.get(transition.dest);
    const symbol = symbols.get(transition.input);
    if (origin === undefined || dest === undefined || symbol === undefined) continue;
    const edges = transition.input === EMPTY_SYMBOL ? epsilon[origin] : groupFor(groups[origin], symbol);
    edges?.push({ dest, place: place++ });
  }
  for (const row of groups) row.sort((left, right) => left.symbol - right.symbol);
  return packGroups(groups, epsilon);
}

function groupFor(row: Group[] | undefined, symbol: number): NumberedEdge[] | undefined {
  const known = row?.find((group) => group.symbol === symbol);
  if (known !== undefined) return known.edges;
  const edges: NumberedEdge[] = [];
  row?.push({ symbol, edges });
  return edges;
}

function packGroups(groups: readonly Group[][], epsilon: readonly NumberedEdge[][]): NfaEdges {
  let groupCount = 0;
  let edgeCount = 0;
  let epsCount = 0;
  for (const row of groups) {
    groupCount += row.length;
    for (const group of row) edgeCount += group.edges.length;
  }
  for (const edges of epsilon) epsCount += edges.length;

  const groupStart = new Uint32Array(groups.length + 1);
  const groupSymbol = new Uint32Array(groupCount);
  const edgeStart = new Uint32Array(groupCount + 1);
  const destinations = new Uint32Array(edgeCount);
  const epsStart = new Uint32Array(epsilon.length + 1);
  const epsDest = new Uint32Array(epsCount);
  const order = new Uint32Array(edgeCount + epsCount);

  let nextGroup = 0;
  let nextEdge = 0;
  groups.forEach((row, state) => {
    for (const group of row) {
      groupSymbol[nextGroup] = group.symbol;
      for (const { dest, place } of group.edges) {
        destinations[nextEdge] = dest;
        order[nextEdge++] = place;
      }
      edgeStart[++nextGroup] = nextEdge;
    }
    groupStart[state + 1] = nextGroup;
  });

  let nextEps = 0;
  epsilon.forEach((edges, state) => {
    for (const { dest, place } of edges) {
      epsDest[nextEps] = dest;
      order[edgeCount + nextEps++] = place;
    }
    epsStart[state + 1] = nextEps;
  });
  return { groupStart, groupSymbol, edgeStart, destinations, epsStart, epsDest, order };
}

/** δ as transitions, in the order they were declared. The objects are new and frozen; their states are the machine's own. */
export function transitionsOf(table: TransitionTable): Set<Transition> {
  const { nfa, states, symbolCount, next, groupStart, groupSymbol, edgeStart, destinations, epsStart, epsDest, order } = table;
  const inputs = [...table.symbols.keys()];
  const declared = new Array<Transition>(order.length);

  function put(edge: number, origin: State, dest: number, input: string | undefined): void {
    const target = states[dest];
    if (target !== undefined && input !== undefined) declared[at(order, edge)] = Object.freeze(new Transition(origin, target, input));
  }

  states.forEach((origin, state) => {
    if (!nfa) {
      for (let symbol = 0; symbol < symbolCount; symbol++) {
        const cell = state * symbolCount + symbol;
        put(cell, origin, at(next, cell) - 1, inputs[symbol]);
      }
      return;
    }
    for (let group = at(groupStart, state); group < at(groupStart, state + 1); group++) {
      const input = inputs[at(groupSymbol, group)];
      for (let edge = at(edgeStart, group); edge < at(edgeStart, group + 1); edge++) put(edge, origin, at(destinations, edge), input);
    }
    for (let edge = at(epsStart, state); edge < at(epsStart, state + 1); edge++) put(destinations.length + edge, origin, at(epsDest, edge), EMPTY_SYMBOL);
  });
  return new Set(declared);
}
