import type { NFA } from "../automata";
import { numbersOf } from "../automata/Automaton";
import { EMPTY_SYMBOL } from "../constants/symbols";
import { NfaRun } from "../core/Runs";
import { statesAt, symbolNumber } from "../utils/NumberedMachine";

export function simulateNFA(w: string[], nfa: NFA, logging: boolean, returnEndState: boolean): boolean | string[] {
  if (logging) console.log("Beginning NFA Simulation");

  // The empty word is logged as one ε step from the start state
  if (w.length === 0) w = [EMPTY_SYMBOL];

  if (logging) console.log("Input Processing Started");
  const machine = numbersOf(nfa);
  const run = new NfaRun(machine.edges);
  let previous = [machine.start];
  run.enter(previous);
  for (const char of w) {
    run.read(symbolNumber(machine, char));
    if (logging) {
      const current = run.states();
      console.log("%o x '%s' -> %o", JSON.stringify(statesAt(machine, previous)), char, JSON.stringify(statesAt(machine, current)));
      previous = current;
    }
  }
  if (logging) console.log("Input Processing Ended");

  const reached = run.states();
  const accepted = reached.some((state) => machine.accepts.has(state));
  if (logging) console.log(accepted ? "Input Accepted!" : "Input Rejected!");
  if (!returnEndState) return accepted;
  // An accepted word ends in the accept states it reached, in the order the machine declares them
  const ends = accepted ? [...machine.accepts].filter((state) => run.has(state)) : reached;
  return statesAt(machine, ends).map((state) => state.name);
}
