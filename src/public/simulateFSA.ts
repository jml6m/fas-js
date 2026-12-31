import type { FSA } from "../automata";
import { simulate } from "../engine/Simulators";
import { toSymbols } from "../globals/globals";
import { requireBoolean, requireFSA, requireStrings } from "../input/checks";

export function simulateFSA(w: string | readonly string[], fsa: FSA, logging?: boolean, returnEndState?: boolean): boolean | string | string[];
export function simulateFSA(w: unknown, fsa: unknown, logging: unknown = false, returnEndState: unknown = false): boolean | string | string[] {
  const machine = requireFSA(fsa);
  return simulate(toSymbols(requireStrings(w)), machine, requireBoolean(logging), requireBoolean(returnEndState));
}
