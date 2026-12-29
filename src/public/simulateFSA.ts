import { simulate } from "../engine/Simulators";
import { toSymbols } from "../globals/globals";
import type { FSA } from "../interfaces/FSA";
import { requireMachine, requireStrings } from "./checks";

export function simulateFSA(w: string | string[], fsa: FSA, logging = false, returnEndState = false): boolean | string | string[] {
  const machine = requireMachine(fsa);
  if (typeof w !== "string" && !Array.isArray(w)) {
    if (logging) console.error("Input w was invalid type: %O", w);
    throw new TypeError(String(w));
  }
  return simulate(toSymbols(requireStrings(w)), machine, logging, returnEndState);
}
