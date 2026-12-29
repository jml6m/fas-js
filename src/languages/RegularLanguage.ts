import type { Automaton } from "../automata";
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
  readonly #automaton: Automaton;

  constructor(automaton: Automaton) {
    super();
    this.#automaton = automaton;
  }

  getClassification(): LanguageClassification {
    return "regular";
  }

  static fromAutomaton(automaton: Automaton): RegularLanguage {
    return new RegularLanguage(automaton);
  }

  contains(word: Word): boolean {
    try {
      return Boolean(simulate(toSymbols(word), this.#automaton));
    } catch (error) {
      if (error instanceof Error && error.message === ErrorCode.INVALID_INPUT_CHAR) {
        return false;
      }
      throw error;
    }
  }

  getAutomaton(): Automaton {
    return this.#automaton;
  }

  getAlphabetSymbols(): readonly AlphabetSymbol[] {
    return languageAlphabetSymbols(this.#automaton);
  }

  toDefinition(): FSADefinition {
    return exportFSADefinition(this.#automaton);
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
    if (!(this.#automaton instanceof NFA)) {
      return this;
    }

    const { definition } = subsetConstruction(this.#automaton);
    return RegularLanguage.fromAutomaton(buildFSA(definition));
  }
}
