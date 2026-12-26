import { NFA } from "../automata";
import type { State } from "../components/State";
import { SUBSET_STATE_SEPARATOR } from "../constants/symbols";
import { instanceOf } from "../globals/globals";
import type { FSA } from "../interfaces/FSA";
import type { TransitionInput } from "../utils/DFAUtils";
import { epsilonClosure as closureOf, move as destinationsOf } from "../utils/TransitionLookup";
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

// One state per name, in name order. The lookup's array order is not the subset key.
function canonical(states: readonly State[]): State[] {
  const unique = new Map<string, State>();
  for (const state of states) {
    if (!unique.has(state.name)) unique.set(state.name, state);
  }
  return [...unique.values()].sort((left, right) => left.name.localeCompare(right.name));
}

// ε-closure E(R): states reachable from R via zero or more ε-transitions.
function epsilonClosure(states: State[], fsa: FSA): State[] {
  return canonical(closureOf(fsa, states));
}

// ⋃_{r∈R} δ(r, a) before applying E(·).
function move(states: State[], symbol: string, fsa: FSA): State[] {
  return canonical(destinationsOf(fsa, states, symbol));
}

function stateSetKey(states: State[]): string {
  return states.map((state) => state.name).join(SUBSET_STATE_SEPARATOR);
}

function subsetWitness(members: State[]): readonly string[] {
  return members.map((state) => state.name).sort();
}

/** Powerset (subset) construction with ε-closure. Requires an NFA: a DFA has the same shape, so the class is checked. */
export function subsetConstruction(nfa: NFA): SubsetConstructionResult {
  if (!instanceOf(NFA, nfa)) {
    throw new TypeError("subsetConstruction requires an NFA");
  }

  const alphabet = languageAlphabetSymbols(nfa);
  const acceptNames = new Set([...nfa.getAcceptStates()].map((state) => state.name));
  const startSet = epsilonClosure([nfa.getStartState()], nfa);

  const setRegistry = new Map<string, string>();
  const setMembers = new Map<string, State[]>();
  const transitions: TransitionInput[] = [];

  function nameSet(states: State[]): string {
    const key = stateSetKey(states);
    const known = setRegistry.get(key);
    if (known !== undefined) return known;
    const name = `d${setRegistry.size}`;
    setRegistry.set(key, name);
    setMembers.set(name, states);
    return name;
  }

  const startName = nameSet(startSet);
  const worklist: State[][] = [startSet];
  const seen = new Set<string>([stateSetKey(startSet)]);

  let deadAdded = false;
  const deadName = "dead";

  for (let currentSet = worklist.pop(); currentSet !== undefined; currentSet = worklist.pop()) {
    const currentName = nameSet(currentSet);

    for (const symbol of alphabet) {
      const moved = move(currentSet, symbol, nfa);
      const closed = moved.length > 0 ? epsilonClosure(moved, nfa) : [];
      let targetName: string;

      if (closed.length === 0) {
        if (!deadAdded) {
          deadAdded = true;
          setMembers.set(deadName, []);
          for (const deadSymbol of alphabet) {
            transitions.push({ from: deadName, to: deadName, input: deadSymbol });
          }
        }
        targetName = deadName;
      } else {
        const key = stateSetKey(closed);
        targetName = nameSet(closed);
        if (!seen.has(key)) {
          seen.add(key);
          worklist.push(closed);
        }
      }

      transitions.push({ from: currentName, to: targetName, input: symbol });
    }
  }

  const states = [...setMembers.keys()];

  const accepts = [...setMembers.entries()].filter(([, members]) => members.some((state) => acceptNames.has(state.name))).map(([name]) => name);

  const subsetOf = new Map<string, readonly string[]>();
  for (const [name, members] of setMembers) {
    subsetOf.set(name, subsetWitness(members));
  }

  return {
    definition: {
      states,
      alphabet,
      transitions,
      start: startName,
      accepts,
    },
    subsetOf,
  };
}
