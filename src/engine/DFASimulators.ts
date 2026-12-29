import type { DFA } from "../automata";
import { numbersOf } from "../automata/Automaton";
import { nextState } from "../core/Runs";
import { stateAt, symbolNumber } from "../utils/NumberedMachine";

export function simulateDFA(w: string[], dfa: DFA, logging: boolean, returnEndState: boolean): boolean | string {
  if (logging) console.log("Beginning DFA Simulation");

  // Step through the DFA. On the empty word the loop does not run, so the start state decides.
  if (logging) console.log("Input Processing Started");
  const machine = numbersOf(dfa);
  let current = machine.start;
  for (const char of w) {
    const previous = current;
    current = nextState(machine.edges, previous, symbolNumber(machine, char));
    if (logging) console.log("%o x '%s' -> %o", JSON.stringify(stateAt(machine, previous)), char, JSON.stringify(stateAt(machine, current)));
  }
  if (logging) console.log("Input Processing Ended");

  const accepted = machine.accepts.has(current);
  if (logging) console.log(accepted ? "Input Accepted!" : "Input Rejected!");
  return returnEndState ? stateAt(machine, current).name : accepted;
}
