import { FSA } from "../automata";

/*
 * What a caller passes in is checked once, by the functions in src/public/ and with these checks. The
 * code behind them trusts its types.
 */

/** The error for a value of the wrong type. It names the value without running any code of it, such as its `toString`. */
export function wrongType(value: unknown): TypeError {
  if (typeof value === "function") return new TypeError("[object Function]");
  return new TypeError(typeof value === "object" && value !== null ? "[object Object]" : String(value));
}

export function requireString(value: unknown): string {
  if (typeof value !== "string") throw wrongType(value);
  return value;
}

/** One string or a list of strings. A list is copied. */
export function requireStrings(value: string | string[]): string | string[] {
  return Array.isArray(value) ? Array.from(value, requireString) : requireString(value);
}

/** Only what createFSA returned passes. */
export function requireFSA(value: unknown): void {
  if (!(value instanceof FSA)) throw wrongType(value);
}
