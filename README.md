# Finite Automaton Simulator

[![CI](https://github.com/jml6m/fas-js/actions/workflows/ci.yml/badge.svg)](https://github.com/jml6m/fas-js/actions/workflows/ci.yml)
[![npm version](https://badge.fury.io/js/fas-js.svg)](https://badge.fury.io/js/fas-js)
[![Known Vulnerabilities](https://snyk.io/test/github/jml6m/fas-js/badge.svg)](https://snyk.io/test/github/jml6m/fas-js)
[![codecov](https://codecov.io/gh/jml6m/fas-js/branch/master/graph/badge.svg)](https://codecov.io/gh/jml6m/fas-js)
[![downloads](https://img.shields.io/npm/dm/fas-js.svg)](https://npmjs.org/package/fas-js)
[![jsDelivr](https://data.jsdelivr.com/v1/package/npm/fas-js/badge)](https://www.jsdelivr.com/package/npm/fas-js)

Easily create and simulate state machines. Import into your own server side or browser based applications.

```mermaid
flowchart LR
    start(( )) --> s((s))
    s -- a --> q1(((q1)))
    s -- b --> r1(((r1)))
    q1 -- a --> q1
    q1 -- b --> q2((q2))
    q2 -- a --> q1
    q2 -- b --> q2
    r1 -- b --> r1
    r1 -- a --> r2((r2))
    r2 -- a --> r2
    r2 -- b --> r1
```

###### Visualization of an FSA

## Installation

Install the package as a runtime dependency. The lowest supported Node.js version is stated under `engines` in [`package.json`](package.json).

```bash
npm install fas-js
```

ESM import:

```javascript
import { createFSA, simulateFSA, stepOnceFSA } from "fas-js";
```

CommonJS:

```javascript
const { createFSA, simulateFSA, stepOnceFSA } = require("fas-js");
```

HTML import:

```html
<script src="https://cdn.jsdelivr.net/npm/fas-js@latest/lib/bundle.js"></script>
```

## Background

A finite automaton is a formally defined state machine, a concept that can then be expanded on to build more complex and powerful computational machines. I highly recommend the book "Introduction to the Theory of Computation" by Michael Sipser if you want to learn more about FSAs and related concepts.

A **Finite State Automaton (FSA)** is defined as a 5-tuple (Q, Σ, δ, q0, F) where:

1. Q is a finite set called **states**.
2. Σ is a finite set called **alphabet**.
3. δ: Q x Σ → Q is the **transition function**.
4. q0 ∈ Q is the **start state**.
5. F ⊆ Q is the set of **accept states**.

An FSA can be conceptualized as a [Directed Graph](https://en.wikipedia.org/wiki/Directed_graph), or more specifically, an [Oriented Graph](https://en.wikipedia.org/wiki/Orientation_(graph_theory)). It's often visualized in this way for teaching and demonstration purposes. It is also important to understand [Sets](https://en.wikipedia.org/wiki/Set_(mathematics)) and their logical operators when working with FSAs.

A **Deterministic Finite Automaton (DFA)** has exactly one transition for each symbol on every state. A **Nondeterministic Finite Automaton (NFA)** may have any number of transitions (including no transition) for an input symbol on any given state. NFAs may also include an ε-transition, a transition that occurs without consuming an input symbol. By definition, all DFAs are also NFAs. It also follows that all NFAs can be represented as a DFA.

## Creation

This library offers one method for creating an FSA. The parameters correspond to the definition above:

**createFSA**(Q: string[], Σ: string | string[], δ: Object[], q0: string, F: string[]): FSA [<>](https://github.com/jml6m/fas-js/blob/HEAD/src/utils/FSAUtils.ts "Source")

### Inputs

**Q** cannot be empty, and each state name must be unique.

```javascript
const states = ["q1", "q2"];
const states2 = ["q1", "q2", "q3", "q4"];
```

**Σ** must contain at least one symbol, and can be passed in as one string or a string array. Cannot contain duplicate symbols. For NFAs, the empty string (ε) is automatically included, but does not count as a symbol.

```javascript
const alphabet = "01"; // ["0", "1"]
const alph_array = ["0", "1", "up", "down", "*"];
```

**δ** is an array of objects that define the transitions between states. This object differs for DFAs and NFAs, and createFSA() will determine which to create based on the structure of this input.

* For DFA: `{from: "origin_state", to: "dest_state", input: "symbol"}`
* For NFA: `{from: "origin_state", to: "dest_state1,dest_state2,...", input: "symbol"}`

Input array for DFAs must contain a transition for each alphabet symbol on each origin state. Thus, the size of δ = size of Σ x size of Q. Σ cannot contain an empty string as a symbol for DFAs.

For NFAs, the `to` field can contain one or more destination states, comma separated, no spaces between state names. The `input` field can be `""`, indicating an ε (empty) transition. In JSON and simulation, always use `""` for ε; graph labels may display ε (U+03B5).

```javascript
const dfa_tfunc = [
    { from: "q1", to: "q2", input: "1" },
    { from: "q2", to: "q1", input: "0" },
    { from: "q2", to: "q2", input: "1" },
    { from: "q1", to: "q1", input: "0" }
];

const nfa_tfunc = [
    { from: "q1", to: "q1", input: "0" },
    { from: "q1", to: "q1,q2", input: "1" },
    { from: "q2", to: "q3", input: "0" },
    { from: "q2", to: "q3", input: "" },
    { from: "q3", to: "q4", input: "1" },
    { from: "q4", to: "q4", input: "0" },
    { from: "q4", to: "q4", input: "1" }
];
```

**q0** is the start state of the FSA. The first symbol of the input string is processed on this state. It must be a member of Q.

```javascript
const start = "q1";
```

**F** is the set of accept states, which determine whether a given input string is "accepted" by the FSA or "rejected". This determination is made after the last symbol of the input has been read. If any of the final states are in the accepting set, that string is accepted.

The set of accept states must be a subset of Q - it can also be an empty set (an FSA that always rejects). For simulation purposes, F is passed in as a string array that cannot contain duplicate states.

```javascript
const accepts = ["q1"]; // Start state can also be an accept state
const accepts2 = ["q3", "q4"];
```

`createFSA()` returns a custom object. This object has no public properties, but does include helper methods available to the user.

```javascript
const dfa = createFSA(states, alphabet, dfa_tfunc, start, accepts);
const nfa = createFSA(states2, alphabet, nfa_tfunc, start, accepts2);
```

**The FSA object** is a value: it can't be changed after it is created.

* The `get…` methods return its parts. `getStates`, `getAcceptStates` and `getTFunc` return a new `Set` each time, so changing that set doesn't change the FSA.
* `getTFunc` also creates new transitions. Compare them by their states and input, not with `===`.
* Memory grows with the number of states and transitions, and is freed when you drop the FSA. `fas-js` sets no limit of its own, but JavaScript does: in Node.js and Chrome, an FSA can have at most 16,777,216 transitions.

### Functions

**getType**(): string - returns either `DFA` or `NFA`.

**generateDigraph**(): string - returns digraph according to [DOT](https://www.graphviz.org/doc/info/lang.html) language to be used for visualization.

Helper methods to fetch the components of the FSA are also available: `getStates`, `getAlphabet`, `getTFunc`, `getStartState`, `getAcceptStates`.

## Simulation

There are two simulation options available:

**simulateFSA**(w: string | string[], fsa: FSA, logging: boolean = false, returnEndState: boolean = false) [<>](https://github.com/jml6m/fas-js/blob/HEAD/src/engine/Simulators.ts "Source")

Runs the entire input `w` through the `fsa`. `w` must only contain symbols from the alphabet defined in `fsa`. By default, the function returns a boolean signifying whether `w` was accepted by the `fsa`. If `returnEndState` is set to true, the function will instead return the final state (string) or the final array of states (string[]), depending on whether `fsa` is a DFA or NFA.

When `returnEndState` is set, a DFA returns the state it ended in. An NFA that accepts `w` returns only the accept states it ended in; an NFA that rejects `w` returns every state it ended in, which may be an empty array. To get every active state at any point, step through the input with `stepOnceFSA`.

**stepOnceFSA**(w: string, qin: string | string[], fsa: FSA, logging: boolean = false) [<>](https://github.com/jml6m/fas-js/blob/HEAD/src/engine/Simulators.ts "Source")

Returns the destination state(s), based on input symbol `w` and input state `qin`, as defined by δ of `fsa`. `w` must match a symbol from the alphabet defined in `fsa` (can also be the empty string). `qin` must be a state in Q, or an array of them on an NFA. Use this function if you'd like to iterate through an input string step-by-step.

<sub>Note: In both functions above, a third `logging` parameter is available (defaults to false) which will print useful messages to the console as the simulator processes the input string. This can be used for debugging purposes or server-side logs. It is recommended to leave it defaulted to false for browser applications.</sub>

### Examples

Both simulators require an FSA object created with createFSA(). Here we will use the FSAs created in the [Inputs](#inputs).

```javascript
// DFA
simulateFSA("", dfa); // true
simulateFSA("0", dfa); // true
simulateFSA("01", dfa); // false
simulateFSA("011", dfa, false, true); // returnEndState: "q2"
stepOnceFSA("1", "q1", dfa); // "q2"

// NFA
simulateFSA("01", nfa); // true
simulateFSA("0100", nfa); // false
simulateFSA("011", nfa, false, true); // returnEndState: ["q3", "q4"]
stepOnceFSA("1", "q1", nfa); // ["q1", "q2", "q3"]
stepOnceFSA("0", ["q1", "q2", "q3"], nfa); // ["q1", "q3"]

// Step a DFA through a string
let state = start;
for (const symbol of "011") {
    state = stepOnceFSA(symbol, state, dfa);
}
accepts.includes(state); // false, state is "q2"

// Step an NFA through a string
let active = start;
for (const symbol of "011") {
    active = stepOnceFSA(symbol, active, nfa);
}
active.some((name) => accepts2.includes(name)); // true, active is ["q1", "q2", "q3", "q4"]

// A symbol longer than one character
const directions = createFSA(["q1", "q2"], ["down", "up"], [
    { from: "q1", to: "q1", input: "down" },
    { from: "q1", to: "q2", input: "up" },
    { from: "q2", to: "q1", input: "down" },
    { from: "q2", to: "q2", input: "up" }
], "q1", ["q2"]);

simulateFSA(["down", "up"], directions); // true
simulateFSA("up", directions); // throws: a string is split, so it reads "u"

stepOnceFSA("up", "q1", directions); // "q2"
stepOnceFSA(["up"], "q1", directions); // throws: it takes one symbol, not an array
```

### Efficient use

* Create an FSA once and reuse it.
* To run the whole input, use `simulateFSA`. It is faster than stepping through it.
* Use `stepOnceFSA` when you need the states along the way.

The two loops above can also be written as one expression each:

```javascript
const endState = [..."011"].reduce((state, symbol) => stepOnceFSA(symbol, state, dfa), start); // "q2"

const endStates = [..."011"].reduce((active, symbol) => stepOnceFSA(symbol, active, nfa), start); // ["q1", "q2", "q3", "q4"]
```

## Demo

The [online demo](https://jml6m.github.io/fas-js-apps/demo/) runs the latest fas-js release in the browser: pick a preset DFA or NFA or write your own, simulate an input or step through it, and follow the active states on its graph.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

This library is distributed under the GPL 3.0 license found in the [LICENSE](LICENSE) file.
