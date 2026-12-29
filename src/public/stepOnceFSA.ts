import { stepOnce } from "../engine/Simulators";
import type { FSA } from "../interfaces/FSA";
import { requireAutomaton, requireString, requireStrings } from "./checks";

export function stepOnceFSA(w: string, qin: string | string[], fsa: FSA, logging = false): string | string[] {
  const symbol = requireString(w);
  const automaton = requireAutomaton(fsa);
  return stepOnce(symbol, requireStrings(qin), automaton, logging);
}
