import { stepOnce } from "../engine/Simulators";
import type { FSA } from "../interfaces/FSA";
import { requireMachine, requireStrings } from "./checks";

export function stepOnceFSA(w: string, qin: string | string[], fsa: FSA, logging = false): string | string[] {
  if (typeof w !== "string") {
    if (logging) console.error("Input w was invalid type: %O", w);
    throw new TypeError(String(w));
  }
  const machine = requireMachine(fsa);
  if (typeof qin !== "string" && !Array.isArray(qin)) {
    if (logging) console.error("Input state was invalid type: %O", qin);
    throw new TypeError(String(qin));
  }
  return stepOnce(w, requireStrings(qin), machine, logging);
}
