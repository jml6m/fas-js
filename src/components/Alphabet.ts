import { ErrorCode } from "../constants/errors";
import { EMPTY_SYMBOL } from "../constants/symbols";
import { count, duplicates } from "../globals/globals";

export class Alphabet {
  sigma: string[];

  constructor(sigma: string | string[]) {
    if (!Array.isArray(sigma)) {
      if (typeof sigma === "string") sigma = [...sigma];
      else throw new TypeError();
    }
    this.sigma = sigma;
    if (duplicates(count(this.sigma)).length > 0) throw new Error(ErrorCode.DUPLICATE_ALPHABET_VALS);
    // At least one real symbol is needed. An NFA's alphabet also holds ε (""), which does not count as one
    if (!this.sigma.some((symbol) => symbol !== EMPTY_SYMBOL)) throw new Error(ErrorCode.EMPTY_ALPHABET);
  }
}
