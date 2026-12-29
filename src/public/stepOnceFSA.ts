import { stepOnce } from "../engine/Simulators";
import type { FSA } from "../interfaces/FSA";
import { requireMachine, requireString, requireStrings } from "./checks";

export function stepOnceFSA(w: string, qin: string | string[], fsa: FSA, logging = false): string | string[] {
  const symbol = requireString(w);
  const machine = requireMachine(fsa);
  return stepOnce(symbol, requireStrings(qin), machine, logging);
}
