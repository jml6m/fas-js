import type { FSA } from "../automata";
import { isCreated } from "../automata";

/*
 * What a caller passes in is checked once, by the functions in src/public/ and with these checks. The
 * code behind them trusts its types.
 */

export function requireString(value: unknown): string {
  if (typeof value !== "string") throw new TypeError(String(value));
  return value;
}

export function requireBoolean(value: unknown): boolean {
  if (typeof value !== "boolean") throw new TypeError(String(value));
  return value;
}

/** One string or a list of strings. A list is copied. */
export function requireStrings(value: unknown): string | string[] {
  return Array.isArray(value) ? Array.from(value, requireString) : requireString(value);
}

/** Only what createFSA returned passes. */
export function requireFSA(value: unknown): FSA {
  if (!isCreated(value)) throw new TypeError(String(value));
  return value;
}
