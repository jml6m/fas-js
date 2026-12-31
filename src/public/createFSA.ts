import type { FSA } from "../automata";
import { asCreated } from "../automata";
import { ErrorCode } from "../constants/errors";
import { toArray, toSymbols } from "../globals/globals";
import { requireString, requireStrings } from "../input/checks";
import type { TransitionInput } from "../utils/FSAUtils";
import { buildFSA } from "../utils/FSAUtils";

// A missing field is an invalid transition. A field that is present and not a string is a type error.
function requireTransition(value: unknown): TransitionInput {
  if (value === null || typeof value !== "object" || Array.isArray(value)) throw new TypeError(String(value));
  if (!("from" in value) || !("to" in value) || !("input" in value)) throw new Error(ErrorCode.INVALID_TRANSITION_OBJECT);
  return {
    from: requireString(Reflect.get(value, "from")),
    to: requireString(Reflect.get(value, "to")),
    input: requireString(Reflect.get(value, "input")),
  };
}

export function createFSA(
  states: string | readonly string[],
  alphabet: string | readonly string[],
  transitions: TransitionInput | readonly TransitionInput[],
  start: string,
  accepts: string | readonly string[]
): FSA;
export function createFSA(states: unknown, alphabet: unknown, transitions: unknown, start: unknown, accepts: unknown): FSA {
  return asCreated(
    buildFSA({
      states: toArray(requireStrings(states)),
      alphabet: toSymbols(requireStrings(alphabet)),
      start: requireString(start),
      accepts: toArray(requireStrings(accepts)),
      transitions: toArray(transitions).map(requireTransition),
    })
  );
}
