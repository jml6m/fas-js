import type { Automaton, DFA } from "../automata";
import { NFA } from "../automata";
import { numbersOf } from "../automata/Automaton";
import type { State } from "../components/State";
import { ErrorCode } from "../constants/errors";
import { nextState, NfaRun } from "../core/Runs";
import { toArray } from "../globals/globals";
import type { NumberedMachine } from "../utils/NumberedMachine";
import { stateAt, stateNumber, stateNumbers, statesAt, symbolNumber } from "../utils/NumberedMachine";
import { simulateDFA } from "./DFASimulators";
import { simulateNFA } from "./NFASimulators";

/*
 * Running a machine, whichever kind it is. The simulators of each kind are in `DFASimulators.ts` and
 * `NFASimulators.ts`, and a new kind is wired in here.
 */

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

function nfaStep(machine: NumberedMachine, from: number[], symbol: string): number[] {
  const run = new NfaRun(machine.edges);
  run.enter(from);
  run.read(symbolNumber(machine, symbol));
  return run.states();
}

/** Runs a whole word, given as its symbols. */
export function simulate(word: string[], machine: DFA | NFA, logging = false, returnEndState = false): boolean | string | string[] {
  if (machine instanceof NFA) return simulateNFA(word, machine, logging, returnEndState);
  return simulateDFA(word, machine, logging, returnEndState);
}

/** Reads one symbol, from the state or states with these names. */
export function stepOnce(symbol: string, from: string | string[], fsa: Automaton, logging = false): string | string[] {
  if (logging) console.log("Input Processing Started");
  const machine = numbersOf(fsa);
  const previous = typeof from === "string" ? stateNumber(machine, from) : stateNumbers(machine, from);

  const current = fsa instanceof NFA ? nfaStep(machine, toArray(previous), symbol) : nextState(machine.edges, onlyState(previous), symbolNumber(machine, symbol));

  // One state for one number, and a list for a list
  function translate(numbers: number | number[]): State | State[] {
    return Array.isArray(numbers) ? statesAt(machine, numbers) : stateAt(machine, numbers);
  }
  const reached = translate(current);
  if (logging) console.log("%o x '%s' -> %o", JSON.stringify(translate(previous)), symbol, JSON.stringify(reached));
  if (logging) console.log("Input Processing Ended");

  return Array.isArray(reached) ? reached.map((state) => state.name) : reached.name;
}
