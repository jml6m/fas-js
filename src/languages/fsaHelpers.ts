import type { FSA } from "../interfaces/FSA";
import { DESTINATION_SEPARATOR, EMPTY_SYMBOL } from "../constants/symbols";
import type { TransitionInput } from "../utils/DFAUtils";

export interface FSADefinition {
  states: string[];
  alphabet: string[];
  transitions: TransitionInput[];
  start: string;
  accepts: string[];
}

export function languageAlphabetSymbols(fsa: FSA): string[] {
  return fsa
    .getAlphabet()
    .sigma.filter(symbol => symbol !== EMPTY_SYMBOL)
    .sort();
}

export function mergeAlphabets(a: string[], b: string[]): string[] {
  const merged = new Set([...a, ...b]);
  return [...merged].sort();
}

export function exportFSADefinition(fsa: FSA): FSADefinition {
  const states = [...fsa.getStates()].map(state => state.name).sort();
  const alphabet = languageAlphabetSymbols(fsa);
  const accepts = [...fsa.getAcceptStates()].map(state => state.name).sort();
  const start = fsa.getStartState().name;

  // Destinations by origin state, then by input symbol
  const grouped = new Map<string, Map<string, Set<string>>>();
  for (const transition of fsa.getTFunc()) {
    const byInput = grouped.get(transition.origin.name) ?? new Map<string, Set<string>>();
    const destinations = byInput.get(transition.input) ?? new Set<string>();
    destinations.add(transition.dest.name);
    byInput.set(transition.input, destinations);
    grouped.set(transition.origin.name, byInput);
  }

  const transitions: TransitionInput[] = [];
  for (const [from, byInput] of grouped) {
    for (const [input, destinations] of byInput) {
      transitions.push({
        from,
        to: [...destinations].sort().join(DESTINATION_SEPARATOR),
        input,
      });
    }
  }

  transitions.sort((left, right) => {
    const byFrom = left.from.localeCompare(right.from);
    if (byFrom !== 0) return byFrom;
    return left.input.localeCompare(right.input);
  });

  return { states, alphabet, transitions, start, accepts };
}

export function cloneDefinitionWithPrefix(definition: FSADefinition, prefix: string): FSADefinition {
  function mapName(name: string): string {
    return `${prefix}${name}`;
  }

  return {
    states: definition.states.map(mapName),
    alphabet: [...definition.alphabet],
    start: mapName(definition.start),
    accepts: definition.accepts.map(mapName),
    transitions: definition.transitions.map(transition => ({
      from: mapName(transition.from),
      to: transition.to
        .split(DESTINATION_SEPARATOR)
        .map(part => mapName(part.trim()))
        .join(DESTINATION_SEPARATOR),
      input: transition.input,
    })),
  };
}

import { createFSA } from "../utils/FSAUtils";

export function buildFromDefinition(definition: FSADefinition): FSA {
  return createFSA(
    definition.states,
    definition.alphabet,
    definition.transitions,
    definition.start,
    definition.accepts
  );
}