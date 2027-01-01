import type { FSA } from "../automata";
import { stepOnce } from "../engine/Simulators";
import { requireBoolean, requireFSA, requireString, requireStrings } from "../input/checks";

export function stepOnceFSA(w: string, qin: string | readonly string[], fsa: FSA, logging = false): string | string[] {
  const symbol = requireString(w);
  requireFSA(fsa);
  return stepOnce(symbol, requireStrings(qin), fsa, requireBoolean(logging));
}
