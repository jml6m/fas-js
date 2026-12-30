import type { FSA } from "../automata";
import { stepOnce } from "../engine/Simulators";
import { requireFSA, requireString, requireStrings } from "../input/checks";

export function stepOnceFSA(w: string, qin: string | string[], fsa: FSA, logging = false): string | string[] {
  const symbol = requireString(w);
  requireFSA(fsa);
  return stepOnce(symbol, requireStrings(qin), fsa, logging);
}
