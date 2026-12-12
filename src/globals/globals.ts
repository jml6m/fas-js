import { type State } from "../components/State";

// The input symbol of an ε (empty) transition, and how it is shown in a graph
export const EMPTY_SYMBOL = "";
export const EPSILON = "ε";

// Array.isArray alone does not narrow a readonly array, so it is wrapped in a type guard
const isList = <T>(value: T | readonly T[]): value is readonly T[] => Array.isArray(value);

/*
 * One value or a list of them, as a new array: a list is copied, so the caller's array is never
 * shared or changed, and anything else (undefined and null included) becomes a one-item array.
 * T must not itself be an array type, or a single value could not be told from a list.
 */
export const toArray = <T>(value: T | readonly T[]): T[] => (isList(value) ? [...value] : [value]);

/*
 * An input word as its symbols. A string is split into code points ("01" -> ["0", "1"], "🙂" -> ["🙂"]),
 * so a symbol longer than one code point has to be passed in an array. An array is copied as it is.
 */
export const toSymbols = (w: string | readonly string[]): string[] => (typeof w === "string" ? [...w] : toArray(w));

// Count number of instances for each string in an array - returns key/val pairs.
// Counted in a Map so that names every object already has (constructor, __proto__) count from zero.
// Keys are the names as strings, as they would be on an object, so 1 and "1" are the same name.
export const count = (names: string[]): Record<string, number> => {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(String(name), (counts.get(String(name)) ?? 0) + 1);
  return Object.fromEntries(counts);
};

// Returns keys with value > 1
export const duplicates = (dict: Record<string, number>): string[] =>
  Object.keys(dict).filter(a => dict[a] > 1);

// Equality function for Arrays containing primitive typed values
export const compare = (
  a1: Array<string | number | boolean>,
  a2: Array<string | number | boolean>
): boolean => {
  const s1 = new Set(a1);
  const s2 = new Set(a2);
  return s1.size === s2.size && [...s1].every(v => s2.has(v));
};

// Check for duplicate keys in a Set<State> input
export const checkStateDuplicates = (states: Set<State>): boolean => {
  const check: Set<string> = new Set();
  for (const item of states) {
    if (check.has(item.name)) return true;
    check.add(item.name);
  }
  return false;
};

export const getOrDefault = <K, V>(map: Map<K, V>, key: K, defaultValue: V): V => {
  const val = map.get(key);
  return val == null ? defaultValue : val;
};

const getConstructorName = (obj: object): string | undefined => {
  try {
    const prototype = Object.getPrototypeOf(obj) as { constructor?: unknown } | null;
    const ctor = prototype?.constructor;
    return typeof ctor === "function" && typeof ctor.name === "string" && ctor.name.length > 0
      ? ctor.name
      : undefined;
  } catch {
    return undefined;
  }
};

export const instanceOf = <T extends object, A extends unknown[]>(
  ctor: abstract new (...args: A) => T,
  obj: unknown
): obj is T => {
  if (obj == null || (typeof obj !== "object" && typeof obj !== "function")) return false;

  try {
    if (obj instanceof ctor) return true;
  } catch {
    return false;
  }

  let ctorName: string | undefined;
  try {
    ctorName = typeof ctor.name === "string" && ctor.name.length > 0 ? ctor.name : undefined;
  } catch {
    return false;
  }

  return Boolean(ctorName) && ctorName === getConstructorName(obj);
};

export const isSubsetOf = <T>(subset: Set<T>, superset: Set<T>): boolean => {
  for (const item of subset) {
    if (!superset.has(item)) return false;
  }
  return true;
};

export const isSupersetOf = <T>(superset: Set<T>, subset: Set<T>): boolean => {
  return isSubsetOf(subset, superset);
};