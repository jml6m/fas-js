import type { Alphabet, State } from "../components";
import { Transition } from "../components/Transition";
import { ErrorCode } from "../constants/errors";
import { EMPTY_SYMBOL } from "../constants/symbols";
import type { EdgeTable } from "../core/EdgeTable";
import { dfaTable, forEachEdge, nfaTable } from "../core/EdgeTable";

/**
 * Q, δ, q0 and F of one machine as numbers, and what the numbers stand for. The number of a state or a symbol is
 * its place in the declaration. The functions in this file translate between the two, and no other code does.
 */
export interface NumberedMachine {
  readonly states: readonly State[];
  readonly numberByName: ReadonlyMap<string, number>;
  readonly numberBySymbol: ReadonlyMap<string, number>; // without ε
  readonly edges: EdgeTable;
  readonly start: number;
  readonly accepts: ReadonlySet<number>;
}

interface MachineParts {
  states: ReadonlySet<State>;
  alphabet: Alphabet;
  tfunc: ReadonlySet<Transition>;
  start: State;
  accepts: ReadonlySet<State>;
}

/** The parts have been validated, so every state and symbol in them has a number. */
export function numberMachine({ alphabet, tfunc, start, accepts, ...parts }: MachineParts, isNFA: boolean): NumberedMachine {
  const states = [...parts.states];
  const numberByName = new Map(states.map((state, number) => [state.name, number]));
  const numberBySymbol = new Map(alphabet.sigma.filter((symbol) => symbol !== EMPTY_SYMBOL).map((symbol, number) => [symbol, number]));
  const names = { numberByName, numberBySymbol };

  const origins = new Uint32Array(tfunc.size);
  const symbols = new Uint32Array(tfunc.size);
  const destinations = new Uint32Array(tfunc.size);
  let place = 0;
  for (const { origin, input, dest } of tfunc) {
    origins[place] = stateNumber(names, origin.name);
    symbols[place] = symbolNumber(names, input);
    destinations[place++] = stateNumber(names, dest.name);
  }
  const declared = { origins, symbols, destinations };
  const edges = isNFA ? nfaTable(declared, states.length, numberBySymbol.size) : dfaTable(declared, numberBySymbol.size);

  return { states, ...names, edges, start: stateNumber(names, start.name), accepts: new Set([...accepts].map((state) => stateNumber(names, state.name))) };
}

export function stateNumber({ numberByName }: Pick<NumberedMachine, "numberByName">, name: string): number {
  const number = numberByName.get(name);
  if (number === undefined) throw new Error(ErrorCode.INVALID_STATE_NAME);
  return number;
}

/** From the lowest number to the highest. A name may be given only once. */
export function stateNumbers(machine: NumberedMachine, names: readonly string[]): number[] {
  const numbers = new Set(names.map((name) => stateNumber(machine, name)));
  if (numbers.size < names.length) throw new Error(ErrorCode.INVALID_STATE_NAME);
  return [...numbers].sort((left, right) => left - right);
}

export function symbolNumber({ numberBySymbol }: Pick<NumberedMachine, "numberBySymbol">, symbol: string): number {
  const number = symbol === EMPTY_SYMBOL ? numberBySymbol.size : numberBySymbol.get(symbol);
  if (number === undefined) throw new Error(ErrorCode.INVALID_INPUT_CHAR);
  return number;
}

export function stateAt({ states }: NumberedMachine, number: number): State {
  const state = states[number];
  if (state === undefined) throw new RangeError("state number");
  return state;
}

export function statesAt(machine: NumberedMachine, numbers: Iterable<number>): State[] {
  return Array.from(numbers, (number) => stateAt(machine, number));
}

/** δ in the order it was declared. The transitions are new and frozen, and their states are the machine's own. */
export function transitionsOf(machine: NumberedMachine): Set<Transition> {
  const inputs = [...machine.numberBySymbol.keys()]; // the number of ε is the next one, and has no entry
  const declared = new Array<Transition>(machine.edges.order.length);
  forEachEdge(machine.edges, (origin, symbol, destination, place) => {
    declared[place] = Object.freeze(new Transition(stateAt(machine, origin), stateAt(machine, destination), inputs[symbol] ?? EMPTY_SYMBOL));
  });
  return new Set(declared);
}
