import { ErrorCode } from "../constants/errors";
import { nextState } from "../core/Runs";
import type { NumberedMachine } from "../utils/NumberedMachine";
import { stateAt, stateNumber, stateNumbers, symbolNumber } from "../utils/NumberedMachine";
import { logStep } from "./logStep";

export function simulateDFA(w: string[], machine: NumberedMachine, logging: boolean, returnEndState: boolean): boolean | string {
  if (logging) console.log("Beginning DFA Simulation");

  // Step through the DFA. On the empty word the loop does not run, so the start state decides.
  if (logging) console.log("Input Processing Started");
  let current = machine.start;
  for (const char of w) {
    const previous = current;
    current = nextState(machine.edges, previous, symbolNumber(machine, char));
    if (logging) logStep(machine, previous, char, current);
  }
  if (logging) console.log("Input Processing Ended");

  const accepted = machine.accepts.has(current);
  if (logging) console.log(accepted ? "Input Accepted!" : "Input Rejected!");
  return returnEndState ? stateAt(machine, current).name : accepted;
}

// A DFA is in one state at a time, so a list has to hold exactly one
function onlyState(states: number | number[]): number {
  if (!Array.isArray(states)) return states;
  if (states.length > 1) {
    console.error("State array can only contain one state for DFAs");
    throw new Error(ErrorCode.INVALID_STATE_ARRAY);
  }
  const [only] = states;
  if (only === undefined) throw new Error(ErrorCode.INPUT_STATE_NOT_FOUND);
  return only;
}

export function stepOnceDFA(symbol: string, from: string | string[], machine: NumberedMachine, logging: boolean): string {
  if (logging) console.log("Input Processing Started");
  const previous = typeof from === "string" ? stateNumber(machine, from) : stateNumbers(machine, from);
  const current = nextState(machine.edges, onlyState(previous), symbolNumber(machine, symbol));
  if (logging) logStep(machine, previous, symbol, current);
  if (logging) console.log("Input Processing Ended");
  return stateAt(machine, current).name;
}
