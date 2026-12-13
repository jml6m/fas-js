import { type FSA } from "../interfaces/FSA";
import { type State, type Alphabet, type Transition } from "../components";
import { ErrorCode } from "../constants/errors";
import { EPSILON, DOT_LABEL_SEPARATOR } from "../constants/dot";
import { EMPTY_SYMBOL } from "../constants/symbols";
import { checkStateDuplicates, isSubsetOf } from "../globals/globals";
import { DFAUtils } from "../utils/DFAUtils";

export class DFA implements FSA {
  // Primary FSA attributes
  #states: Set<State>;
  #alphabet: Alphabet;
  #tfunc: Set<Transition>;
  #start: State;
  #accepts: Set<State>;

  // Intermediary attributes used in constructor
  #paths: Map<State, Set<string>>; // States mapped to each member of Σ, will be empty after constructor returns
  #links = new Map<string, Set<string>>(); // State names mapped to their dest state names
  #utils: typeof DFAUtils;

  constructor(
    states: Set<State>,
    alphabet: Alphabet,
    tfunc: Set<Transition>,
    start: State,
    accepts: Set<State> | Record<string, never>,
    utils: typeof DFAUtils = DFAUtils // a subclass passes its own
  ) {
    // initialize utils
    this.#utils = utils;

    // states validations
    if (checkStateDuplicates(states)) throw new Error(ErrorCode.DUPLICATE_STATE_NAMES);
    this.#states = states;

    this.#alphabet = alphabet;

    // Create paths map
    this.#paths = this.#utils.createPaths(this.#states, this.#alphabet);

    // Start/Accept validations
    if (!states.has(start)) throw new Error(ErrorCode.START_STATE_NOT_FOUND);
    this.#start = start;
    if (Object.keys(accepts).length === 0 && accepts.constructor === Object) accepts = new Set([]); // Allow for {}
    if (!isSubsetOf(accepts as Set<State>, states)) throw new Error(ErrorCode.ACCEPTS_NOT_SUBSET);
    this.#accepts = accepts as Set<State>;

    // TFunc validations
    this.#tfunc = this.#utils.validateTFunc(this.#states, this.#paths, tfunc, this.#alphabet);
  }

  /*
   * Getters
   */
  getStates(): Set<State> {
    return this.#states;
  }
  getAlphabet(): Alphabet {
    return this.#alphabet;
  }
  getTFunc(): Set<Transition> {
    return this.#tfunc;
  }
  getStartState(): State {
    return this.#start;
  }
  getAcceptStates(): Set<State> {
    return this.#accepts;
  }
  getType(): string {
    return "DFA";
  }

  generateDigraph(): string {
    // Prep outputs
    const acceptArr: string[] = [];
    for (const state of this.#accepts) acceptArr.push(state.name);

    // Duplicate origin/dest combinations should share a line
    const pairs = new Map<string, string>();
    [...this.#tfunc].map(function (t: Transition) {
      const key: string = t.origin.name + t.dest.name;
      let _input: string = t.input;
      if (_input === EMPTY_SYMBOL) _input = EPSILON;
      const _line = pairs.get(key);
      if (_line === undefined) {
        pairs.set(key, t.origin.name + " -> " + t.dest.name + ' [ label = "' + _input + '" ];');
      } else {
        /*
         * To edit an existing line, split out the input(s), convert to number, sort them ascending, and add the new one
         */
        // A line is always written with its label in quotes
        const [, _oldinput] = _line.split('"');
        if (_oldinput === undefined) return;
        const _toAdd: string[] = _oldinput.split(DOT_LABEL_SEPARATOR);
        _toAdd.push(_input);
        _toAdd.sort();
        pairs.set(key, _line.replace('"' + _oldinput + '"', '"' + _toAdd.toString() + '"'));
      }
    });

    // return template literal
    return `digraph fsa {
          ${this.#utils
            .determineStateOrder(this.#links, this.#tfunc, this.#states, this.#start, this.#accepts)
            .map(function (str: string) {
              if (acceptArr.includes(str)) return str + " [shape = doublecircle];";
              else return str;
            })
            .join("\n\t")}
          rankdir=LR;
          node [shape = point ]; qi;
          node [shape = circle];
          qi -> ${this.#start.name};
          ${[...pairs.values()].join("\n\t")}
      }
      `;
  }
}