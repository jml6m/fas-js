import type { FSA } from "../automata";
import { simulate } from "../engine/Simulators";
import { toSymbols } from "../globals/globals";
import { requireBoolean, requireFSA, requireStrings } from "../input/checks";

export function simulateFSA(w: string | readonly string[], fsa: FSA, logging = false, returnEndState = false): boolean | string | string[] {
  requireFSA(fsa);
  return simulate(toSymbols(requireStrings(w)), fsa, requireBoolean(logging), requireBoolean(returnEndState));
}
