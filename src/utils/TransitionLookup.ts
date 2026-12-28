import type { State } from "../components";
import { ErrorCode } from "../constants/errors";
import { EMPTY_SYMBOL } from "../constants/symbols";
import type { TransitionTable } from "./TransitionTable";
import { at } from "./TransitionTable";

// Member list plus a position array. Membership is constant time and clear is logical.
interface SparseSet {
  dense: number[];
  sparse: Uint32Array;
  size: number;
}

/** Room for the steps of one NFA call. The call makes it and drops it, so the library keeps nothing between calls. */
interface Workspace {
  readonly active: SparseSet;
  readonly moved: SparseSet;
}

export function workspaceFor(table: TransitionTable): Workspace {
  return { active: makeSparse(table.states.length), moved: makeSparse(table.states.length) };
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

function ordered(table: TransitionTable, set: SparseSet): State[] {
  const states: State[] = [];
  for (const id of memberIds(set)) {
    const state = table.states[id];
    if (state !== undefined) states.push(state);
  }
  return states;
}

function asSet(states: readonly State[]): Set<State> {
  const result = new Set<State>();
  for (const state of states) result.add(state);
  return result;
}

function fill(table: TransitionTable, set: SparseSet, states: readonly State[]): void {
  clear(set);
  for (const state of states) {
    const id = table.idOf.get(state);
    if (id !== undefined) add(set, id);
  }
}

function close(table: TransitionTable, set: SparseSet): void {
  let cursor = 0;
  while (cursor < set.size) {
    const id = set.dense[cursor];
    cursor = cursor + 1;
    if (id === undefined) continue;
    const from = at(table.epsStart, id);
    const to = at(table.epsStart, id + 1);
    for (let edge = from; edge < to; edge++) add(set, at(table.epsDest, edge));
  }
}

function follow(table: TransitionTable, set: SparseSet, into: SparseSet, symbol: string): void {
  clear(into);
  if (symbol === EMPTY_SYMBOL) {
    for (let index = 0; index < set.size; index++) {
      const id = set.dense[index];
      if (id === undefined) continue;
      const from = at(table.epsStart, id);
      const to = at(table.epsStart, id + 1);
      for (let edge = from; edge < to; edge++) add(into, at(table.epsDest, edge));
    }
    return;
  }
  const symbolId = table.symbols.get(symbol);
  if (symbolId === undefined) return;
  for (let index = 0; index < set.size; index++) {
    const id = set.dense[index];
    if (id === undefined) continue;
    const group = findGroup(table, id, symbolId);
    if (group < 0) continue;
    const from = at(table.edgeStart, group);
    const to = at(table.edgeStart, group + 1);
    for (let edge = from; edge < to; edge++) add(into, at(table.destinations, edge));
  }
}

function findGroup(table: TransitionTable, stateId: number, symbolId: number): number {
  let lo = at(table.groupStart, stateId);
  let hi = at(table.groupStart, stateId + 1);
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    const found = at(table.groupSymbol, mid);
    if (found === symbolId) return mid;
    if (found < symbolId) lo = mid + 1;
    else hi = mid;
  }
  return -1;
}

export function dfaDestination(table: TransitionTable, state: State, symbol: string): State {
  if (symbol !== EMPTY_SYMBOL && !table.symbols.has(symbol)) throw new Error(ErrorCode.INVALID_INPUT_CHAR);
  const id = table.idOf.get(state);
  if (id === undefined) throw new Error(ErrorCode.INPUT_STATE_NOT_FOUND);
  // The empty string reads nothing, and a DFA has no ε-transitions to follow
  if (symbol === EMPTY_SYMBOL) return state;
  const symbolId = table.symbols.get(symbol);
  if (symbolId === undefined) throw new Error(ErrorCode.INVALID_INPUT_CHAR);
  const stored = at(table.next, id * table.symbolCount + symbolId);
  if (stored === 0) throw new Error(ErrorCode.INVALID_TRANSITION_OBJECT);
  const found = table.states[stored - 1];
  if (found === undefined) throw new Error(ErrorCode.INVALID_TRANSITION_OBJECT);
  return found;
}

export function nfaDestinations(table: TransitionTable, states: readonly State[], symbol: string, { active, moved }: Workspace): Set<State> {
  if (!table.symbols.has(symbol)) throw new Error(ErrorCode.INVALID_INPUT_CHAR);
  fill(table, active, states);
  close(table, active);
  if (symbol === EMPTY_SYMBOL) return asSet(ordered(table, active));
  follow(table, active, moved, symbol);
  close(table, moved);
  return asSet(ordered(table, moved));
}

export function move(table: TransitionTable, states: readonly State[], symbol: string, { active, moved }: Workspace): State[] {
  if (!table.symbols.has(symbol)) throw new Error(ErrorCode.INVALID_INPUT_CHAR);
  fill(table, active, states);
  follow(table, active, moved, symbol);
  return ordered(table, moved);
}

export function epsilonClosure(table: TransitionTable, states: readonly State[], { active }: Workspace): State[] {
  fill(table, active, states);
  close(table, active);
  return ordered(table, active);
}

export function resolveState(table: TransitionTable, name: string): State {
  const found = table.byName.get(name);
  if (found === undefined) throw new Error(ErrorCode.INVALID_STATE_NAME);
  return found;
}

export function resolveStates(table: TransitionTable, names: readonly string[]): State[] {
  if (names.length === 0) return [];
  const wanted = new Set<string>();
  for (const name of names) {
    if (!table.byName.has(name)) throw new Error(ErrorCode.INVALID_STATE_NAME);
    wanted.add(name);
  }
  const found: State[] = [];
  for (const name of wanted) {
    const named = table.byName.get(name);
    if (named !== undefined) found.push(named);
  }
  if (found.length !== names.length) throw new Error(ErrorCode.INVALID_STATE_NAME);
  found.sort((left, right) => (table.idOf.get(left) ?? 0) - (table.idOf.get(right) ?? 0));
  return found;
}
