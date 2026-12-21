import type { State } from "../components/State";
import { EMPTY_SYMBOL } from "../constants/symbols";
import type { NFA } from "../automata";
import { ownAccepts, ownStart } from "../automata/owned";
import type { FSAUtils } from "../utils";

export function simulateNFA(
  w: string[],
  nfa: InstanceType<typeof NFA>,
  utils: InstanceType<typeof FSAUtils>,
  logging: boolean,
  returnEndState: boolean
): boolean | string[] {
  if (logging) console.log("Beginning NFA Simulation");

  // On the empty word nothing is read, but the ε-closure of the start state still decides: one ε step computes it
  if (w.length === 0) w = [EMPTY_SYMBOL];

  if (logging) console.log("Input Processing Started");
  let currentState: State[] = [ownStart(nfa)];
  for (const char of w) {
    const prevState: State[] = currentState;
    currentState = [...(utils.receiveInput(nfa, char, currentState) as Set<State>)];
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
  for (const _accState of ownAccepts(nfa)) {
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
