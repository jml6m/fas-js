import { simulate } from "../engine/Simulators";
import { toSymbols } from "../globals/globals";
import type { FSA } from "../interfaces/FSA";
import { requireAutomaton, requireStrings } from "./checks";

export function simulateFSA(w: string | string[], fsa: FSA, logging = false, returnEndState = false): boolean | string | string[] {
  const automaton = requireAutomaton(fsa);
  return simulate(toSymbols(requireStrings(w)), automaton, logging, returnEndState);
}
