import type { State, Transition } from "../components";
import { ErrorCode } from "../constants/errors";
import { EMPTY_SYMBOL } from "../constants/symbols";
import type { FSA } from "../interfaces/FSA";

// Member list plus a position array. Membership is constant time and clear is logical.
interface SparseSet {
  dense: number[];
  sparse: Uint32Array;
  size: number;
}

// DFA destinations sit in next[q * k + a], stored one past the state id so 0 means "no edge".
// NFA edges are per-state symbol groups, each a contiguous run of destinations. ε is separate.
interface IntegerLookup {
  readonly states: readonly State[];
  readonly idOf: ReadonlyMap<State, number>;
  readonly byName: ReadonlyMap<string, readonly State[]>;
  readonly symbols: ReadonlyMap<string, number>;
  readonly symbolCount: number;
  readonly next: Uint32Array;
  readonly groupStart: Uint32Array;
  readonly groupSymbol: Uint32Array;
  readonly edgeStart: Uint32Array;
  readonly destinations: Uint32Array;
  readonly epsStart: Uint32Array;
  readonly epsDest: Uint32Array;
  readonly active: SparseSet;
  readonly moved: SparseSet;
}

interface Bucket {
  symbol: number;
  dests: number[];
}

const compiled = new WeakMap<object, IntegerLookup>();

// The constructors register a machine after it is sealed. A later step reads this lookup.
// A machine this copy did not build is absent, and each call builds a lookup it does not keep.
export function compile(machine: FSA): void {
  compiled.set(machine, build(machine, machine.getType() === "NFA"));
}

function lookupFor(machine: FSA, nfa: boolean): IntegerLookup {
  const found = compiled.get(machine);
  if (found !== undefined) return found;
  return build(machine, nfa);
}

// The checker types every typed-array read as number | undefined. This is the only read.
function at(table: Uint32Array, index: number): number {
  const value = table[index];
  if (value === undefined) throw new RangeError("transition lookup");
  return value;
}

function makeSparse(count: number): SparseSet {
  return { dense: [], sparse: new Uint32Array(count), size: 0 };
}

function clear(set: SparseSet): void {
  set.size = 0;
}

function has(set: SparseSet, id: number): boolean {
  const slot = set.sparse[id];
  return slot !== undefined && slot < set.size && set.dense[slot] === id;
}

function add(set: SparseSet, id: number): void {
  if (has(set, id)) return;
  set.sparse[id] = set.size;
  set.dense[set.size] = id;
  set.size = set.size + 1;
}

function memberIds(set: SparseSet): number[] {
  // A copy, so the result is not a view of the set the next step will reuse.
  const ids: number[] = [];
  for (let index = 0; index < set.size; index++) {
    const id = set.dense[index];
    if (id !== undefined) ids.push(id);
  }
  ids.sort((left, right) => left - right);
  return ids;
}

function build(machine: FSA, nfa: boolean): IntegerLookup {
  const states: State[] = [];
  const idOf = new Map<State, number>();
  const byName = new Map<string, State[]>();
  for (const state of machine.getStates()) {
    idOf.set(state, states.length);
    states.push(state);
    const named = byName.get(state.name);
    if (named === undefined) byName.set(state.name, [state]);
    else named.push(state);
  }

  const symbols = new Map<string, number>();
  for (const symbol of machine.getAlphabet().sigma) {
    if (!symbols.has(symbol)) symbols.set(symbol, symbols.size);
  }

  const count = states.length;
  const symbolCount = symbols.size;
  const next = new Uint32Array(nfa ? 0 : count * symbolCount);
  // A DFA step reads next. The group tables and the two scratch sets are for an NFA.
  const tables = nfa ? nfaTables(machine, idOf, symbols, count) : emptyNfaTables();
  if (!nfa) {
    for (const transition of machine.getTFunc()) addDfaEdge(idOf, symbols, next, symbolCount, transition);
  }
  const scratch = nfa ? count : 0;
  return {
    states,
    idOf,
    byName,
    symbols,
    symbolCount,
    next,
    ...tables,
    active: makeSparse(scratch),
    moved: makeSparse(scratch),
  };
}

function emptyNfaTables(): Pick<IntegerLookup, "groupStart" | "groupSymbol" | "edgeStart" | "destinations" | "epsStart" | "epsDest"> {
  return {
    groupStart: new Uint32Array(0),
    groupSymbol: new Uint32Array(0),
    edgeStart: new Uint32Array(0),
    destinations: new Uint32Array(0),
    epsStart: new Uint32Array(0),
    epsDest: new Uint32Array(0),
  };
}

function nfaTables(
  machine: FSA,
  idOf: ReadonlyMap<State, number>,
  symbols: ReadonlyMap<string, number>,
  count: number
): Pick<IntegerLookup, "groupStart" | "groupSymbol" | "edgeStart" | "destinations" | "epsStart" | "epsDest"> {
  const buckets: Bucket[][] = [];
  const epsilon: number[][] = [];
  for (let id = 0; id < count; id++) {
    buckets.push([]);
    epsilon.push([]);
  }
  for (const transition of machine.getTFunc()) addNfaEdge(idOf, symbols, buckets, epsilon, transition);
  for (const row of buckets) row.sort((left, right) => left.symbol - right.symbol);
  return pack(count, buckets, epsilon);
}

function addDfaEdge(idOf: ReadonlyMap<State, number>, symbols: ReadonlyMap<string, number>, next: Uint32Array, symbolCount: number, transition: Transition): void {
  const origin = idOf.get(transition.origin);
  const dest = idOf.get(transition.dest);
  const symbol = symbols.get(transition.input);
  if (origin === undefined || dest === undefined || symbol === undefined) return;
  const index = origin * symbolCount + symbol;
  if (at(next, index) !== 0) return;
  next[index] = dest + 1;
}

function addNfaEdge(idOf: ReadonlyMap<State, number>, symbols: ReadonlyMap<string, number>, buckets: Bucket[][], epsilon: number[][], transition: Transition): void {
  const origin = idOf.get(transition.origin);
  const dest = idOf.get(transition.dest);
  if (origin === undefined || dest === undefined) return;
  if (transition.input === EMPTY_SYMBOL) {
    const list = epsilon[origin];
    if (list !== undefined) list.push(dest);
    return;
  }
  const symbol = symbols.get(transition.input);
  const row = buckets[origin];
  if (symbol === undefined || row === undefined) return;
  let bucket: Bucket | undefined;
  for (const existing of row) if (existing.symbol === symbol) bucket = existing;
  if (bucket === undefined) {
    bucket = { symbol, dests: [] };
    row.push(bucket);
  }
  bucket.dests.push(dest);
}

function pack(
  count: number,
  buckets: readonly Bucket[][],
  epsilon: readonly number[][]
): Pick<IntegerLookup, "groupStart" | "groupSymbol" | "edgeStart" | "destinations" | "epsStart" | "epsDest"> {
  let groupCount = 0;
  let edgeCount = 0;
  let epsCount = 0;
  for (const row of buckets) {
    groupCount += row.length;
    for (const bucket of row) edgeCount += bucket.dests.length;
  }
  for (const list of epsilon) epsCount += list.length;

  const groupStart = new Uint32Array(count + 1);
  const groupSymbol = new Uint32Array(groupCount);
  const edgeStart = new Uint32Array(groupCount + 1);
  const destinations = new Uint32Array(edgeCount);
  const epsStart = new Uint32Array(count + 1);
  const epsDest = new Uint32Array(epsCount);

  let group = 0;
  let edge = 0;
  for (let state = 0; state < count; state++) {
    groupStart[state] = group;
    const row = buckets[state];
    if (row === undefined) continue;
    for (const bucket of row) {
      groupSymbol[group] = bucket.symbol;
      edgeStart[group] = edge;
      for (const dest of bucket.dests) {
        destinations[edge] = dest;
        edge = edge + 1;
      }
      group = group + 1;
    }
  }
  groupStart[count] = group;
  edgeStart[group] = edge;

  let epsEdge = 0;
  for (let state = 0; state < count; state++) {
    epsStart[state] = epsEdge;
    const list = epsilon[state];
    if (list === undefined) continue;
    for (const dest of list) {
      epsDest[epsEdge] = dest;
      epsEdge = epsEdge + 1;
    }
  }
  epsStart[count] = epsEdge;
  return { groupStart, groupSymbol, edgeStart, destinations, epsStart, epsDest };
}

function ordered(lookup: IntegerLookup, set: SparseSet): State[] {
  const states: State[] = [];
  for (const id of memberIds(set)) {
    const state = lookup.states[id];
    if (state !== undefined) states.push(state);
  }
  return states;
}

function asSet(states: readonly State[]): Set<State> {
  const result = new Set<State>();
  for (const state of states) result.add(state);
  return result;
}

function fill(lookup: IntegerLookup, set: SparseSet, states: readonly State[]): void {
  clear(set);
  for (const state of states) {
    const id = lookup.idOf.get(state);
    if (id !== undefined) add(set, id);
  }
}

function close(lookup: IntegerLookup, set: SparseSet): void {
  let cursor = 0;
  while (cursor < set.size) {
    const id = set.dense[cursor];
    cursor = cursor + 1;
    if (id === undefined) continue;
    const from = at(lookup.epsStart, id);
    const to = at(lookup.epsStart, id + 1);
    for (let edge = from; edge < to; edge++) add(set, at(lookup.epsDest, edge));
  }
}

function follow(lookup: IntegerLookup, set: SparseSet, into: SparseSet, symbol: string): void {
  clear(into);
  if (symbol === EMPTY_SYMBOL) {
    for (let index = 0; index < set.size; index++) {
      const id = set.dense[index];
      if (id === undefined) continue;
      const from = at(lookup.epsStart, id);
      const to = at(lookup.epsStart, id + 1);
      for (let edge = from; edge < to; edge++) add(into, at(lookup.epsDest, edge));
    }
    return;
  }
  const symbolId = lookup.symbols.get(symbol);
  if (symbolId === undefined) return;
  for (let index = 0; index < set.size; index++) {
    const id = set.dense[index];
    if (id === undefined) continue;
    const group = findGroup(lookup, id, symbolId);
    if (group < 0) continue;
    const from = at(lookup.edgeStart, group);
    const to = at(lookup.edgeStart, group + 1);
    for (let edge = from; edge < to; edge++) add(into, at(lookup.destinations, edge));
  }
}

function findGroup(lookup: IntegerLookup, stateId: number, symbolId: number): number {
  let lo = at(lookup.groupStart, stateId);
  let hi = at(lookup.groupStart, stateId + 1);
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    const found = at(lookup.groupSymbol, mid);
    if (found === symbolId) return mid;
    if (found < symbolId) lo = mid + 1;
    else hi = mid;
  }
  return -1;
}

export function dfaDestination(machine: FSA, state: State, symbol: string): State {
  const lookup = lookupFor(machine, false);
  if (symbol !== EMPTY_SYMBOL && !lookup.symbols.has(symbol)) throw new Error(ErrorCode.INVALID_INPUT_CHAR);
  const id = lookup.idOf.get(state);
  if (id === undefined) throw new Error(ErrorCode.INPUT_STATE_NOT_FOUND);
  // The empty string reads nothing, and a DFA has no ε-transitions to follow
  if (symbol === EMPTY_SYMBOL) return state;
  const symbolId = lookup.symbols.get(symbol);
  if (symbolId === undefined) throw new Error(ErrorCode.INVALID_INPUT_CHAR);
  const stored = at(lookup.next, id * lookup.symbolCount + symbolId);
  if (stored === 0) throw new Error(ErrorCode.INVALID_TRANSITION_OBJECT);
  const found = lookup.states[stored - 1];
  if (found === undefined) throw new Error(ErrorCode.INVALID_TRANSITION_OBJECT);
  return found;
}

export function nfaDestinations(machine: FSA, states: readonly State[], symbol: string): Set<State> {
  const lookup = lookupFor(machine, true);
  if (!lookup.symbols.has(symbol)) throw new Error(ErrorCode.INVALID_INPUT_CHAR);
  fill(lookup, lookup.active, states);
  close(lookup, lookup.active);
  if (symbol === EMPTY_SYMBOL) return asSet(ordered(lookup, lookup.active));
  follow(lookup, lookup.active, lookup.moved, symbol);
  close(lookup, lookup.moved);
  return asSet(ordered(lookup, lookup.moved));
}

export function move(machine: FSA, states: readonly State[], symbol: string): State[] {
  const lookup = lookupFor(machine, true);
  if (!lookup.symbols.has(symbol)) throw new Error(ErrorCode.INVALID_INPUT_CHAR);
  fill(lookup, lookup.active, states);
  follow(lookup, lookup.active, lookup.moved, symbol);
  return ordered(lookup, lookup.moved);
}

export function epsilonClosure(machine: FSA, states: readonly State[]): State[] {
  const lookup = lookupFor(machine, true);
  fill(lookup, lookup.active, states);
  close(lookup, lookup.active);
  return ordered(lookup, lookup.active);
}

export function resolveState(machine: FSA, name: string): State {
  const lookup = lookupFor(machine, machine.getType() === "NFA");
  const named = lookup.byName.get(name);
  const found = named?.[named.length - 1];
  if (found === undefined) throw new Error(ErrorCode.INVALID_STATE_NAME);
  return found;
}

export function resolveStates(machine: FSA, names: readonly string[]): State[] {
  const lookup = lookupFor(machine, machine.getType() === "NFA");
  if (names.length === 0) return [];
  const wanted = new Set<string>();
  for (const name of names) {
    if (!lookup.byName.has(name)) throw new Error(ErrorCode.INVALID_STATE_NAME);
    wanted.add(name);
  }
  const found: State[] = [];
  for (const name of wanted) {
    const named = lookup.byName.get(name);
    if (named !== undefined) for (const state of named) found.push(state);
  }
  if (found.length !== names.length) throw new Error(ErrorCode.INVALID_STATE_NAME);
  found.sort((left, right) => (lookup.idOf.get(left) ?? 0) - (lookup.idOf.get(right) ?? 0));
  return found;
}
