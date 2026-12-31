# Style guide

Rules for the code in `src/` that go beyond formatting. Unless a section says otherwise, each one
is enforced by ESLint ([`eslint.config.js`](eslint.config.js), with the project's own rules in
[`eslint-rules/`](eslint-rules/index.js)) or by the compiler ([`tsconfig.json`](tsconfig.json)).
No comment switches a check off, in any file: not `eslint-disable`, `@ts-expect-error`,
`prettier-ignore`, `markdownlint-disable` or `c8 ignore`. When a rule is wrong for a case, the rule is
changed, in a reviewed change to the configuration.

## Functions and types

The base is typescript-eslint's `recommended-type-checked` and `stylistic-type-checked` rule sets,
which read the types the compiler works out. On top of them:

- **A named function is a function declaration**, at module scope and inside another function:
  `export function toSymbols(w: string): string[] { ... }`, not `export const toSymbols = (...) =>`.
  An arrow function is for a callback, or where the name needs a type annotation
  (`const isBlank: Check = (text) => ...`).
- **Code is a class with its own state, or a function.** A class holds fields, and its methods use
  them or are its public interface (reviewed, not linted). Everything else is a function
  declaration, exported only when another module calls it.
- **No class with only static methods**, and no function at module scope that runs at once to return
  a class. A static method that creates an instance is fine.
- **No exported object that only collects a file's functions**, such as
  `export const Circle = { area, volume }`: if `volume` is never used, nothing reports it. Write
  `export function area` and `export function volume` instead. Reviewed, not linted.
- **An exported function or method states its return type**, so that what a module promises does
  not change when its body does.
- **`src/` uses the globals of the JavaScript language and `console`, no others.** `process`, `Buffer`,
  `window`, `document`, `setTimeout` and `URL` exist only in some of the environments the library
  works in, so none of them compiles. `lib` and `types` in [`tsconfig.json`](tsconfig.json) set
  this, and [`src/environment.d.ts`](src/environment.d.ts) declares the part of `console` that is
  used. Don't write `declare const process` where you need it: that file is the only one that may
  declare something. `globalThis`, `eval` and `Function` reach past the list, so they are refused.
- **`===` and `!==`**, except against `null`, where `== null` covers `undefined` as well.
- **`T[]` for a simple element type** (`string[]`, `State[]`), **`Array<T>` for anything longer**
  (`Array<string | number>`).
- **A read by index or key may find nothing** (`noUncheckedIndexedAccess`): `list[0]` and
  `record[key]` are `T | undefined`, and the code says what happens then. Where the entry is always
  there, write the code so that the compiler can see it (destructure, iterate the entries) instead
  of asserting it.
- **No check for a value the types rule out.** The check is removed. What a JavaScript caller may
  pass by mistake is checked once, in the public functions, and the parameter's type stays the
  type the function works on.
- **A parameter is not widened with `null` or `undefined`.** A caller that holds `T | undefined`
  narrows before the call. A function that works without an argument takes an optional parameter
  (`logging = false`), which is not written as `boolean | undefined`. A return type or a local may
  be `T | undefined`. Reviewed, not linted.
- **Types are imported in a statement of their own:** `import type { State } from "./State"`, and
  a module that gives both has two statements, one for its values and one for its types. Never
  `import { type State }`. The same for exports.
- **A private member is written with `#`** (`#states`), not with the keyword `private`. The keyword is
  checked by the compiler only: in the published JavaScript the member is an ordinary property that
  any caller can list, read and change. An automaton is a value, so callers must not reach its
  state. Some guides advise against `#` because of what it costs when it is compiled to an older
  version of the language. Here it is not: the version that `target` in
  [`tsconfig.json`](tsconfig.json) names has it built in.
- **A class whose objects a caller gets hides itself:** `static { hideClass(this); }`. JavaScript puts a link
  to the class on every object (`machine.constructor`), and the classes are internal.
  [`test/created-machine.spec.js`](test/created-machine.spec.js) lists everything a machine leads to.
- **A private field that is never assigned outside the constructor is `readonly`.** A field whose
  value does not depend on a constructor parameter is initialised where it is declared; one that
  does is declared with its type and assigned in the constructor.
- **A type is stated once.** `const seen = new Set<string>()`, not
  `const seen: Set<string> = new Set<string>()`.
- **No type assertion**, neither `value as T` nor `value!`, and no `#field!: T`: each tells the
  compiler something it then no longer checks. Narrow the value instead
  (`if (state === undefined) throw ...`), and assign the field in the constructor. `as const` is not
  an assertion and is fine.

The rule sets bring the rest, with automatic fixes for most of it: an object type is an
`interface`, type arguments go on the constructor (`new Map<string, State>()`), `includes()`
instead of `indexOf() !== -1`, `??` instead of a null check with a fallback, and no annotation or
assertion that repeats what the compiler already knows.

## Comments

Reviewed, not linted.

- A comment says what the code cannot say for itself: what a function is for, why a line is the
  way it is, a real trap.
- A comment does not repeat what a rule or the compiler already enforces: the type of a value, the
  form a line has to take, or why a check the compiler asked for is there. The rule is the
  guidance; a comment next to it is a second copy that goes out of date.

## Constants

1. **A constant names a decision, not a value.** The test: if the value changed, would every use
   have to change with it? If two uses could change separately they are two constants, even when
   they share a value today. `","` is two constants here: the separator between the destination
   states of an NFA transition, and the one between the symbols of an edge label.
2. **Constants live only in [`src/constants/`](src/constants/symbols.ts)**, one file per topic,
   imported from their own file (there is no index file). Each has a comment on the line above
   saying what it is for; one comment may cover an unbroken run of related constants.
3. **A constants file holds values only**: no function, no class, and no value imported or
   re-exported from the rest of `src/`. A type may be imported from anywhere.
4. **Outside that folder there is no constant value at module scope**: no literal, no fallback or
   calculation with a literal part, and no collection that holds literals, bare or wrapped
   (`Object.freeze({...})`, `new Set([...])`, `as const`). Module state (`let`), functions and
   classes are not constants.
5. **No magic numbers outside the folder**, other than 0, 1 and -1. A number that belongs to one
   function may be a named `const` inside that function.
6. **A string declared in the folder is not written out again** anywhere else in `src/`. When a
   literal matches a constant, use the constant whose purpose matches; when none does, add a new
   one. Never use a constant only because its value matches.
7. **Neutral values are never constants**: a space, a line break, 0, 1 and -1 are written where
   they are used. The empty string is the one exception in this library: it is the ε symbol
   (`EMPTY_SYMBOL`), so it is a decision and is not written out elsewhere.

### Naming

- A value is `UPPER_CASE`.
- An enum-like object, a closed set of named values such as `ErrorCode`, is `PascalCase`, and its
  members are `UPPER_CASE`. There is no `enum`: the compiler refuses it (`erasableSyntaxOnly`).

### Exact, read-only types

A constant keeps the type the compiler works out for it, so that a misspelled member does not
compile and nothing can assign to it.

- No type annotation, and no other type given with `as` or `<T>`. To check a shape, use
  `satisfies`, which does not replace the type.
- An array or object is written `as const`, or passed to `Object.freeze()`. `Object.freeze()` is
  shallow, so a literal that holds another array or object is written `as const`.
- A `Set` or `Map` is typed `ReadonlySet` or `ReadonlyMap`: the one annotation that is asked for.
- The compiler also refuses dot access through an index signature
  (`noPropertyAccessFromIndexSignature`), so a catalog that lost its member names could not be
  read the usual way.

### Good to know

- The list of declared strings is read from the folder when ESLint starts. The command line and CI
  always see the current list; an editor may need its ESLint server restarted after a constant is
  added.
- Not covered: literal types (`type T = "a"`), and patterns written inside a function.
