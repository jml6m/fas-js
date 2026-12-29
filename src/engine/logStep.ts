import type { NumberedMachine } from "../utils/NumberedMachine";
import { stateAt, statesAt } from "../utils/NumberedMachine";

/** Prints one step: the states before it, the symbol, and the states after it. */
export function logStep(machine: NumberedMachine, before: number | number[], symbol: string, after: number | number[]): void {
  function print(numbers: number | number[]): string {
    return JSON.stringify(Array.isArray(numbers) ? statesAt(machine, numbers) : stateAt(machine, numbers));
  }
  console.log("%o x '%s' -> %o", print(before), symbol, print(after));
}
