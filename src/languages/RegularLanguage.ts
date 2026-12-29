import type { FSA } from "../automata";
import { NFA } from "../automata";
import { ErrorCode } from "../constants/errors";
import { simulate } from "../engine/Simulators";
import { toSymbols } from "../globals/globals";
import type { FSADefinition } from "../utils/FSAUtils";
import { buildFSA } from "../utils/FSAUtils";
import { exportFSADefinition, languageAlphabetSymbols } from "./fsaHelpers";
import type { AlphabetSymbol, LanguageClassification, Word } from "./Language";
import { Language } from "./Language";
import { concatDefinitions, kleeneStarDefinition, unionDefinitions } from "./LanguageOperations";
import { subsetConstruction } from "./NFAtoDFA";

export class RegularLanguage extends Language {
  readonly #fsa: FSA;

  constructor(fsa: FSA) {
    super();
    this.#fsa = fsa;
  }

  getClassification(): LanguageClassification {
    return "regular";
  }

  static fromAutomaton(fsa: FSA): RegularLanguage {
    return new RegularLanguage(fsa);
  }

  contains(word: Word): boolean {
    try {
      return Boolean(simulate(toSymbols(word), this.#fsa));
    } catch (error) {
      if (error instanceof Error && error.message === ErrorCode.INVALID_INPUT_CHAR) {
        return false;
      }
      throw error;
    }
  }

  getAutomaton(): FSA {
    return this.#fsa;
  }

  getAlphabetSymbols(): readonly AlphabetSymbol[] {
    return languageAlphabetSymbols(this.#fsa);
  }

  toDefinition(): FSADefinition {
    return exportFSADefinition(this.#fsa);
  }

  union(other: RegularLanguage): RegularLanguage {
    const definition = unionDefinitions(this.toDefinition(), other.toDefinition());
    return RegularLanguage.fromAutomaton(buildFSA(definition));
  }

  concat(other: RegularLanguage): RegularLanguage {
    const definition = concatDefinitions(this.toDefinition(), other.toDefinition());
    return RegularLanguage.fromAutomaton(buildFSA(definition));
  }

  kleeneStar(): RegularLanguage {
    const definition = kleeneStarDefinition(this.toDefinition());
    return RegularLanguage.fromAutomaton(buildFSA(definition));
  }

  toDFA(): RegularLanguage {
    if (!(this.#fsa instanceof NFA)) {
      return this;
    }

    const { definition } = subsetConstruction(this.#fsa);
    return RegularLanguage.fromAutomaton(buildFSA(definition));
  }
}
