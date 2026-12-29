/**
 * The transitions of one machine as numbers: a list of edges, sorted by origin and then by symbol. States and
 * symbols are counted from 0, and ε has the number after the last symbol.
 *
 * A DFA has one edge for each state and symbol, so the edge of state q on symbol a is q * symbolCount + a.
 *
 * An NFA can have any number of them. There the edges of state q are edgeStart[q] up to edgeStart[q + 1], and
 * edgeSymbol has the symbol of each edge. In a DFA these two are empty.
 */
export interface EdgeTable {
  readonly symbolCount: number; // without ε
  readonly destinations: Uint32Array;
  readonly order: Uint32Array; // the place of each edge in the declaration
  readonly edgeStart: Uint32Array;
  readonly edgeSymbol: Uint32Array;
}

/** Edges in the order they were declared: edge i goes from origins[i] to destinations[i] and reads symbols[i]. */
export interface DeclaredEdges {
  readonly origins: Uint32Array;
  readonly symbols: Uint32Array;
  readonly destinations: Uint32Array;
}

// Every DFA shares this empty array, which nothing writes to
const NOT_STORED = new Uint32Array(0);

// The compiler types every read of a typed array as number | undefined. This is the only read.
export function at(list: Uint32Array, index: number): number {
  const value = list[index];
  if (value === undefined) throw new RangeError("edge table");
  return value;
}

/** The table of a DFA. */
export function dfaTable({ origins, symbols, destinations }: DeclaredEdges, symbolCount: number): EdgeTable {
  const order = new Uint32Array(origins.length);
  origins.forEach((origin, place) => {
    order[origin * symbolCount + at(symbols, place)] = place;
  });
  return { symbolCount, destinations: pick(destinations, order), order, edgeStart: NOT_STORED, edgeSymbol: NOT_STORED };
}

/** The table of an NFA. Two counting sorts, by symbol and then by origin, so the time is linear in the number of edges. */
export function nfaTable({ origins, symbols, destinations }: DeclaredEdges, stateCount: number, symbolCount: number): EdgeTable {
  const edgeStart = startsOf(origins, stateCount);
  const declared = origins.map((_, place) => place);
  const bySymbol = sortPlaces(declared, symbols, startsOf(symbols, symbolCount + 1));
  const order = sortPlaces(bySymbol, origins, edgeStart);
  return { symbolCount, destinations: pick(destinations, order), order, edgeStart, edgeSymbol: pick(symbols, order) };
}

function pick(list: Uint32Array, places: Uint32Array): Uint32Array {
  return places.map((place) => at(list, place));
}

// Where the places with each key start once they are sorted by key. One more entry says where the last key ends.
function startsOf(keys: Uint32Array, keyCount: number): Uint32Array {
  const starts = new Uint32Array(keyCount + 1);
  for (const key of keys) starts[key + 1] = at(starts, key + 1) + 1;
  for (let key = 0; key < keyCount; key++) starts[key + 1] = at(starts, key + 1) + at(starts, key);
  return starts;
}

// The places sorted by key. Places with the same key stay in the order they came in.
function sortPlaces(places: Uint32Array, keys: Uint32Array, starts: Uint32Array): Uint32Array {
  const free = starts.slice();
  const sorted = new Uint32Array(places.length);
  for (const place of places) {
    const key = at(keys, place);
    const slot = at(free, key);
    sorted[slot] = place;
    free[key] = slot + 1;
  }
  return sorted;
}

/** Calls `visit` for every edge. `place` is where the edge was declared. */
export function forEachEdge(
  { symbolCount, destinations, order, edgeStart, edgeSymbol }: EdgeTable,
  visit: (origin: number, symbol: number, destination: number, place: number) => void
): void {
  if (edgeStart === NOT_STORED) {
    destinations.forEach((destination, edge) => {
      visit(Math.floor(edge / symbolCount), edge % symbolCount, destination, at(order, edge));
    });
    return;
  }
  for (let origin = 0; origin < edgeStart.length - 1; origin++) {
    const end = at(edgeStart, origin + 1);
    for (let edge = at(edgeStart, origin); edge < end; edge++) visit(origin, at(edgeSymbol, edge), at(destinations, edge), at(order, edge));
  }
}
