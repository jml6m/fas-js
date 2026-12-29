import type { NumberedMachine } from "../automata";
import { EMPTY_SYMBOL } from "../constants/symbols";
import { NfaRun } from "../core/Runs";
import { toArray } from "../globals/globals";
import { logStep } from "./logStep";

export function simulateNFA(w: string[], machine: NumberedMachine, logging: boolean, returnEndState: boolean): boolean | string[] {
  if (logging) console.log("Beginning NFA Simulation");

  // The empty word is logged as one ε step from the start state
  if (w.length === 0) w = [EMPTY_SYMBOL];

  if (logging) console.log("Input Processing Started");
  const run = new NfaRun(machine.edges);
  let previous = [machine.start];
  run.enter(previous);
  for (const char of w) {
    run.read(machine.symbolNumber(char));
    if (logging) {
      const current = run.states();
      logStep(machine, previous, char, current);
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
  return machine.statesAt(ends).map((state) => state.name);
}

export function stepOnceNFA(symbol: string, from: string | string[], machine: NumberedMachine, logging: boolean): string[] {
  if (logging) console.log("Input Processing Started");
  const previous = typeof from === "string" ? machine.stateNumber(from) : machine.stateNumbers(from);
  const run = new NfaRun(machine.edges);
  run.enter(toArray(previous));
  run.read(machine.symbolNumber(symbol));
  const current = run.states();
  if (logging) logStep(machine, previous, symbol, current);
  if (logging) console.log("Input Processing Ended");
  return machine.statesAt(current).map((state) => state.name);
}
