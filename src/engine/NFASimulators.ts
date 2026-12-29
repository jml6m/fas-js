import { EMPTY_SYMBOL } from "../constants/symbols";
import { NfaRun } from "../core/Runs";
import { toArray } from "../globals/globals";
import type { NumberedMachine } from "../utils/NumberedMachine";
import { stateNumber, stateNumbers, statesAt, symbolNumber } from "../utils/NumberedMachine";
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
    run.read(symbolNumber(machine, char));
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
  return statesAt(machine, ends).map((state) => state.name);
}

export function stepOnceNFA(symbol: string, from: string | string[], machine: NumberedMachine, logging: boolean): string[] {
  if (logging) console.log("Input Processing Started");
  const previous = typeof from === "string" ? stateNumber(machine, from) : stateNumbers(machine, from);
  const run = new NfaRun(machine.edges);
  run.enter(toArray(previous));
  run.read(symbolNumber(machine, symbol));
  const current = run.states();
  if (logging) logStep(machine, previous, symbol, current);
  if (logging) console.log("Input Processing Ended");
  return statesAt(machine, current).map((state) => state.name);
}
