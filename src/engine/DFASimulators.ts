import type { DFA } from "../automata";
import { tableOf } from "../automata/DFA";
import type { State } from "../components/State";
import { dfaDestination } from "../utils/TransitionLookup";

export function simulateDFA(w: string[], dfa: InstanceType<typeof DFA>, logging: boolean, returnEndState: boolean): boolean | string {
  if (logging) console.log("Beginning DFA Simulation");

  // Step through the DFA. On the empty word the loop does not run, so the start state decides.
  if (logging) console.log("Input Processing Started");
  const table = tableOf(dfa);
  let currentState: State = dfa.getStartState();
  for (const char of w) {
    const prevState: State = currentState;
    currentState = dfaDestination(table, prevState, char);
    if (logging) console.log("%o x '%s' -> %o", JSON.stringify(prevState), char, JSON.stringify(currentState));
  }
  if (logging) console.log("Input Processing Ended");

  // Check for acceptance
  if (dfa.getAcceptStates().has(currentState)) {
    if (logging) console.log("Input Accepted!");
    if (returnEndState) return currentState.name;
    else return true;
  } else {
    if (logging) console.log("Input Rejected!");
    if (returnEndState) return currentState.name;
    else return false;
  }
}
