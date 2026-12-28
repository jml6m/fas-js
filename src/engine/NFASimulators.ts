import type { NFA } from "../automata";
import { tableOf } from "../automata/DFA";
import type { State } from "../components/State";
import { EMPTY_SYMBOL } from "../constants/symbols";
import { nfaDestinations, workspaceFor } from "../utils/TransitionLookup";

export function simulateNFA(w: string[], nfa: InstanceType<typeof NFA>, logging: boolean, returnEndState: boolean): boolean | string[] {
  if (logging) console.log("Beginning NFA Simulation");

  // On the empty word nothing is read, but the ε-closure of the start state still decides: one ε step computes it
  if (w.length === 0) w = [EMPTY_SYMBOL];

  if (logging) console.log("Input Processing Started");
  const table = tableOf(nfa);
  const space = workspaceFor(table);
  let currentState: State[] = [nfa.getStartState()];
  for (const char of w) {
    const prevState: State[] = currentState;
    currentState = [...nfaDestinations(table, currentState, char, space)];
    if (logging) console.log("%o x '%s' -> %o", JSON.stringify(prevState), char, JSON.stringify(currentState));
  }
  if (logging) console.log("Input Processing Ended");

  /*
   * Check for acceptance or rejection.
   * If returnEndState:
   *    If accept, return all final accept states.
   *    If reject, return all final states or if no final state return empty string
   */
  const retObj: string[] = [];
  for (const _accState of nfa.getAcceptStates()) {
    if (currentState.includes(_accState)) {
      if (!returnEndState) {
        if (logging) console.log("Input Accepted!");
        return true;
      }
      retObj.push(_accState.name);
    }
  }
  if (retObj.length > 0) {
    if (logging) console.log("Input Accepted!");
    return retObj;
  }

  if (logging) console.log("Input Rejected!");
  if (returnEndState) {
    if (currentState.length > 0) {
      for (const _cState of currentState) retObj.push(_cState.name);
    }
    return retObj;
  } else {
    return false;
  }
}
