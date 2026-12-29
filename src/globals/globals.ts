import type { State } from "../components/State";

// Array.isArray alone does not narrow a readonly array, so it is wrapped in a type guard
function isList<T>(value: T | readonly T[]): value is readonly T[] {
  return Array.isArray(value);
}

/*
 * One value or a list of them, as a new array: a list is copied, so the caller's array is never
 * shared or changed, and anything else (undefined and null included) becomes a one-item array.
 * T must not itself be an array type, or a single value could not be told from a list.
 */
export function toArray<T>(value: T | readonly T[]): T[] {
  return isList(value) ? [...value] : [value];
}

/*
 * An input word as its symbols. A string is split into code points ("01" -> ["0", "1"], "🙂" -> ["🙂"]),
 * so a symbol longer than one code point has to be passed in an array. An array is copied as it is.
 */
export function toSymbols(w: string | readonly string[]): string[] {
  return typeof w === "string" ? [...w] : toArray(w);
}

// Count number of instances for each string in an array - returns key/val pairs.
// Counted in a Map so that names every object already has (constructor, __proto__) count from zero.
// Keys are the names as strings, as they would be on an object, so 1 and "1" are the same name.
export function count(names: string[]): Record<string, number> {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(String(name), (counts.get(String(name)) ?? 0) + 1);
  return Object.fromEntries(counts);
}

// Returns keys with value > 1
export function duplicates(dict: Record<string, number>): string[] {
  const repeated: string[] = [];
  for (const [name, instances] of Object.entries(dict)) {
    if (instances > 1) repeated.push(name);
  }
  return repeated;
}

// Equality function for Arrays containing primitive typed values
export function compare(a1: Array<string | number | boolean>, a2: Array<string | number | boolean>): boolean {
  const s1 = new Set(a1);
  const s2 = new Set(a2);
  return s1.size === s2.size && [...s1].every((v) => s2.has(v));
}

// Check for duplicate keys in a Set<State> input
export function checkStateDuplicates(states: Set<State>): boolean {
  const check = new Set<string>();
  for (const item of states) {
    if (check.has(item.name)) return true;
    check.add(item.name);
  }
  return false;
}

export function isSubsetOf<T>(subset: Set<T>, superset: Set<T>): boolean {
  for (const item of subset) {
    if (!superset.has(item)) return false;
  }
  return true;
}

export function isSupersetOf<T>(superset: Set<T>, subset: Set<T>): boolean {
  return isSubsetOf(subset, superset);
}
