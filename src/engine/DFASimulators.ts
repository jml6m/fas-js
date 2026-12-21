import type { State } from "../components/State";
import type { DFA } from "../automata";
import { ownAccepts, ownStart } from "../automata/owned";
import type { FSAUtils } from "../utils";

export function simulateDFA(
  w: string[],
  dfa: InstanceType<typeof DFA>,
  utils: InstanceType<typeof FSAUtils>,
  logging: boolean,
  returnEndState: boolean
): boolean | string {
  if (logging) console.log("Beginning DFA Simulation");

  // Step through the DFA. On the empty word the loop does not run, so the start state decides.
  if (logging) console.log("Input Processing Started");
  let currentState: State = ownStart(dfa);
  for (const char of w) {
    const prevState: State = currentState;
    currentState = utils.receiveInput(dfa, char, prevState) as State;
    if (logging) console.log("%o x '%s' -> %o", JSON.stringify(prevState), char, JSON.stringify(currentState));
  }
  if (logging) console.log("Input Processing Ended");

  // Check for acceptance
  if (ownAccepts(dfa).has(currentState)) {
    if (logging) console.log("Input Accepted!");
    if (returnEndState) return currentState.name;
    else return true;
  } else {
    if (logging) console.log("Input Rejected!");
    if (returnEndState) return currentState.name;
    else return false;
  }
}
