import type { FSA } from "../automata";
import { simulate } from "../engine/Simulators";
import { toSymbols } from "../globals/globals";
import { requireFSA, requireStrings } from "../input/checks";

export function simulateFSA(w: string | string[], fsa: FSA, logging = false, returnEndState = false): boolean | string | string[] {
  requireFSA(fsa);
  return simulate(toSymbols(requireStrings(w)), fsa, logging, returnEndState);
}
