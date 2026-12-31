import type { FSA } from "../automata";
import { stepOnce } from "../engine/Simulators";
import { requireBoolean, requireFSA, requireString, requireStrings } from "../input/checks";

export function stepOnceFSA(w: string, qin: string | readonly string[], fsa: FSA, logging?: boolean): string | string[];
export function stepOnceFSA(w: unknown, qin: unknown, fsa: unknown, logging: unknown = false): string | string[] {
  const symbol = requireString(w);
  const machine = requireFSA(fsa);
  return stepOnce(symbol, requireStrings(qin), machine, requireBoolean(logging));
}
