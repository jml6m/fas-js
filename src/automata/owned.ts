import type { Alphabet, State, Transition } from "../components";
import type { FSA } from "../interfaces/FSA";

// Collections the automaton keeps. The set getters hand out copies, so a caller cannot change these.
interface OwnedAutomaton {
  states: Set<State>;
  alphabet: Alphabet;
  transitions: Set<Transition>;
  start: State;
  accepts: Set<State>;
}

const ownedByMachine = new WeakMap<object, OwnedAutomaton>();

// The constructors register the machine they just built. A transition lookup reads this, not the getters.
export function keepOwned(machine: object, owned: OwnedAutomaton): void {
  ownedByMachine.set(machine, owned);
}

function ownedOf(machine: object): OwnedAutomaton | undefined {
  return ownedByMachine.get(machine);
}

// A machine this copy did not build is missing from the map. Its getters are the only view of it,
// and each call sees whatever those getters return then.
export function ownStates(machine: FSA): Set<State> {
  return ownedOf(machine)?.states ?? machine.getStates();
}

export function ownAlphabet(machine: FSA): Alphabet {
  return ownedOf(machine)?.alphabet ?? machine.getAlphabet();
}

export function ownTransitions(machine: FSA): Set<Transition> {
  return ownedOf(machine)?.transitions ?? machine.getTFunc();
}

export function ownStart(machine: FSA): State {
  return ownedOf(machine)?.start ?? machine.getStartState();
}

export function ownAccepts(machine: FSA): Set<State> {
  return ownedOf(machine)?.accepts ?? machine.getAcceptStates();
}
