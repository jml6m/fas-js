import type { State, Transition } from "../components";
import type { FSA } from "../interfaces/FSA";
import { ErrorCode } from "../constants/errors";
import { EMPTY_SYMBOL } from "../constants/symbols";
import { ownAlphabet, ownStates, ownTransitions } from "../automata/owned";

// One hash map per state: symbol to destination ids, plus ε destinations beside it.
interface HashLookup {
  readonly states: readonly State[];
  readonly idOf: ReadonlyMap<State, number>;
  readonly byName: ReadonlyMap<string, readonly State[]>;
  readonly symbols: ReadonlyMap<string, number>;
  readonly next: ReadonlyMap<number, ReadonlyMap<string, number>>;
  readonly groups: ReadonlyMap<number, ReadonlyMap<string, readonly number[]>>;
  readonly epsilon: ReadonlyMap<number, readonly number[]>;
  readonly seen: Set<number>;
  readonly moved: Set<number>;
}

const compiled = new WeakMap<object, HashLookup>();

// The constructors register a machine after it is sealed. A later step reads this lookup.
// A machine this copy did not build is absent, and each call builds a lookup it does not keep.
export function compile(machine: FSA): void {
  compiled.set(machine, build(machine, machine.getType() === "NFA"));
}

function lookupFor(machine: FSA, nfa: boolean): HashLookup {
  const found = compiled.get(machine);
  if (found !== undefined) return found;
  return build(machine, nfa);
}

function build(machine: FSA, nfa: boolean): HashLookup {
  const states: State[] = [];
  const idOf = new Map<State, number>();
  const byName = new Map<string, State[]>();
  for (const state of ownStates(machine)) {
    idOf.set(state, states.length);
    states.push(state);
    const named = byName.get(state.name);
    if (named === undefined) byName.set(state.name, [state]);
    else named.push(state);
  }

  const symbols = new Map<string, number>();
  for (const symbol of ownAlphabet(machine).sigma) {
    if (!symbols.has(symbol)) symbols.set(symbol, symbols.size);
  }

  const next = new Map<number, Map<string, number>>();
  const groups = new Map<number, Map<string, number[]>>();
  const epsilon = new Map<number, number[]>();
  for (const transition of ownTransitions(machine)) addEdge(nfa, idOf, next, groups, epsilon, transition);

  return { states, idOf, byName, symbols, next, groups, epsilon, seen: new Set(), moved: new Set() };
}

function addEdge(
  nfa: boolean,
  idOf: ReadonlyMap<State, number>,
  next: Map<number, Map<string, number>>,
  groups: Map<number, Map<string, number[]>>,
  epsilon: Map<number, number[]>,
  transition: Transition
): void {
  const origin = idOf.get(transition.origin);
  const dest = idOf.get(transition.dest);
  if (origin === undefined || dest === undefined) return;
  if (nfa && transition.input === EMPTY_SYMBOL) {
    pushDest(epsilon, origin, dest);
    return;
  }
  if (!nfa) {
    const row = rowOf(next, origin);
    if (!row.has(transition.input)) row.set(transition.input, dest);
    return;
  }
  pushDest(groupsOf(groups, origin), transition.input, dest);
}

function rowOf(table: Map<number, Map<string, number>>, origin: number): Map<string, number> {
  const row = table.get(origin);
  if (row !== undefined) return row;
  const created = new Map<string, number>();
  table.set(origin, created);
  return created;
}

function groupsOf(table: Map<number, Map<string, number[]>>, origin: number): Map<string, number[]> {
  const row = table.get(origin);
  if (row !== undefined) return row;
  const created = new Map<string, number[]>();
  table.set(origin, created);
  return created;
}

function pushDest<K>(table: Map<K, number[]>, key: K, dest: number): void {
  const list = table.get(key);
  if (list === undefined) table.set(key, [dest]);
  else list.push(dest);
}

function ordered(lookup: HashLookup, ids: ReadonlySet<number>): State[] {
  const sorted = [...ids].sort((left, right) => left - right);
  const states: State[] = [];
  for (const id of sorted) {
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

function addStates(lookup: HashLookup, into: Set<number>, states: readonly State[]): void {
  for (const state of states) {
    const id = lookup.idOf.get(state);
    if (id !== undefined) into.add(id);
  }
}

function close(lookup: HashLookup, active: Set<number>): void {
  const stack = [...active];
  while (stack.length > 0) {
    const id = stack.pop();
    if (id === undefined) continue;
    const dests = lookup.epsilon.get(id);
    if (dests === undefined) continue;
    for (const dest of dests) {
      if (active.has(dest)) continue;
      active.add(dest);
      stack.push(dest);
    }
  }
}

export function dfaDestination(machine: FSA, state: State, symbol: string): State {
  const lookup = lookupFor(machine, false);
  if (!lookup.symbols.has(symbol)) throw new Error(ErrorCode.INVALID_INPUT_CHAR);
  const id = lookup.idOf.get(state);
  if (id === undefined) throw new Error(ErrorCode.INPUT_STATE_NOT_FOUND);
  const dest = lookup.next.get(id)?.get(symbol);
  const found = dest === undefined ? undefined : lookup.states[dest];
  if (found === undefined) throw new Error(ErrorCode.INVALID_TRANSITION_OBJECT);
  return found;
}

export function nfaDestinations(machine: FSA, states: readonly State[], symbol: string): Set<State> {
  const lookup = lookupFor(machine, true);
  if (!lookup.symbols.has(symbol)) throw new Error(ErrorCode.INVALID_INPUT_CHAR);
  const active = lookup.seen;
  active.clear();
  addStates(lookup, active, states);
  close(lookup, active);
  if (symbol === EMPTY_SYMBOL) return asSet(ordered(lookup, active));
  const moved = lookup.moved;
  moved.clear();
  for (const id of active) {
    const dests = lookup.groups.get(id)?.get(symbol);
    if (dests === undefined) continue;
    for (const dest of dests) moved.add(dest);
  }
  close(lookup, moved);
  return asSet(ordered(lookup, moved));
}

// One ε-step, without the closure. Subset construction can call this with the closure below.
export function move(machine: FSA, states: readonly State[], symbol: string): State[] {
  const lookup = lookupFor(machine, true);
  if (!lookup.symbols.has(symbol)) throw new Error(ErrorCode.INVALID_INPUT_CHAR);
  const moved = lookup.moved;
  moved.clear();
  for (const state of states) {
    const id = lookup.idOf.get(state);
    if (id === undefined) continue;
    const dests = symbol === EMPTY_SYMBOL ? lookup.epsilon.get(id) : lookup.groups.get(id)?.get(symbol);
    if (dests === undefined) continue;
    for (const dest of dests) moved.add(dest);
  }
  return ordered(lookup, moved);
}

export function epsilonClosure(machine: FSA, states: readonly State[]): State[] {
  const lookup = lookupFor(machine, true);
  const active = lookup.seen;
  active.clear();
  addStates(lookup, active, states);
  close(lookup, active);
  return ordered(lookup, active);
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
