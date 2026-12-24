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
    // An alphabet is a nonempty set of symbols, and the empty string (ε) is not one of them
    if (!this.sigma.some((symbol) => symbol !== EMPTY_SYMBOL)) throw new Error(ErrorCode.EMPTY_ALPHABET);
  }
}
