import { NFA } from "../automata";
import { numbersOf } from "../automata/DFA";
import { SUBSET_STATE_SEPARATOR } from "../constants/symbols";
import { NfaRun } from "../core/Runs";
import type { TransitionInput } from "../utils/DFAUtils";
import { statesAt, symbolNumber } from "../utils/NumberedMachine";
import { languageAlphabetSymbols } from "./fsaHelpers";

interface SubsetConstructionDefinition {
  states: string[];
  alphabet: string[];
  transitions: TransitionInput[];
  start: string;
  accepts: string[];
}

interface SubsetConstructionResult {
  definition: SubsetConstructionDefinition;
  /** DFA state name → sorted NFA state names in that subset (empty for dead). */
  subsetOf: ReadonlyMap<string, readonly string[]>;
}

/** Powerset (subset) construction with ε-closure. Requires an NFA: a DFA has the same shape, so the class is checked. */
export function subsetConstruction(nfa: NFA): SubsetConstructionResult {
  if (!(nfa instanceof NFA)) {
    throw new TypeError("subsetConstruction requires an NFA");
  }

  const alphabet = languageAlphabetSymbols(nfa);
  const machine = numbersOf(nfa);
  const run = new NfaRun(machine.edges);

  const transitions: TransitionInput[] = [];
  const nameOf = new Map<string, string>(); // the name of each subset's DFA state
  const members = new Map<string, number[]>(); // the subset that each DFA state stands for
  const worklist: Array<[string, number[]]> = [];

  function nameSubset(subset: number[]): string {
    const key = subset.join(SUBSET_STATE_SEPARATOR);
    const known = nameOf.get(key);
    if (known !== undefined) return known;
    const name = `d${nameOf.size}`;
    nameOf.set(key, name);
    members.set(name, subset);
    worklist.push([name, subset]);
    return name;
  }

  // Every subset is closed: a run is also in the states that ε leads to
  run.enter([machine.start]);
  const start = nameSubset(run.states());
  const dead = "dead";

  for (let next = worklist.pop(); next !== undefined; next = worklist.pop()) {
    const [from, origins] = next;
    for (const input of alphabet) {
      // E(⋃_{r∈R} δ(r, a))
      run.enter(origins);
      run.read(symbolNumber(machine, input));
      const subset = run.states();

      if (subset.length === 0 && !members.has(dead)) {
        members.set(dead, []);
        for (const symbol of alphabet) transitions.push({ from: dead, to: dead, input: symbol });
      }
      transitions.push({ from, to: subset.length === 0 ? dead : nameSubset(subset), input });
    }
  }

  const accepts: string[] = [];
  const subsetOf = new Map<string, readonly string[]>();
  for (const [name, subset] of members) {
    if (subset.some((state) => machine.accepts.has(state))) accepts.push(name);
    const names = statesAt(machine, subset).map((state) => state.name);
    subsetOf.set(name, names.sort());
  }
  return { definition: { states: [...members.keys()], alphabet, transitions, start, accepts }, subsetOf };
}
