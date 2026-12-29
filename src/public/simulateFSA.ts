import { simulate } from "../engine/Simulators";
import { toSymbols } from "../globals/globals";
import type { FSA } from "../interfaces/FSA";
import { requireMachine, requireStrings } from "./checks";

export function simulateFSA(w: string | string[], fsa: FSA, logging = false, returnEndState = false): boolean | string | string[] {
  const machine = requireMachine(fsa);
  return simulate(toSymbols(requireStrings(w)), machine, logging, returnEndState);
}
