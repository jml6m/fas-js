import { ErrorCode } from "../constants/errors";
import { count, duplicates } from "../globals/globals";
import { requireString } from "../utils/requireString";

export class Alphabet {
  sigma: string[];

  constructor(sigma: string | string[]) {
    if (!Array.isArray(sigma)) {
      if (typeof sigma === "string") sigma = [...sigma];
      else throw new TypeError();
    }
    for (const symbol of sigma) requireString(symbol);
    this.sigma = sigma;
    if (duplicates(count(this.sigma)).length > 0) throw new Error(ErrorCode.DUPLICATE_ALPHABET_VALS);
  }
}