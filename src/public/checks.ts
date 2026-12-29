import { DFA, NFA } from "../automata";

/*
 * What a caller passes in is checked once, in this folder. The code behind it trusts the types.
 */

export function requireString(value: unknown): string {
  if (typeof value !== "string") throw new TypeError(String(value));
  return value;
}

/** One string or a list of strings. A list is copied. */
export function requireStrings(value: string | string[]): string | string[] {
  return Array.isArray(value) ? Array.from(value, requireString) : requireString(value);
}

/** The machine that createFSA made. From here on its type is the class, which no other object has. */
export function requireMachine(fsa: unknown): DFA | NFA {
  if (fsa instanceof DFA || fsa instanceof NFA) return fsa;
  throw new TypeError(String(fsa));
}
