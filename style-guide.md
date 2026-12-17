# Style guide

Rules for the code in `src/` that go beyond formatting. Each one is enforced by ESLint
([`eslint.config.js`](eslint.config.js), with the project's own rules in
[`eslint-rules/`](eslint-rules/index.js)) or by the compiler ([`tsconfig.json`](tsconfig.json)).
Inline `eslint-disable` comments are switched off: when a rule is wrong for a case, the rule is
changed, in a reviewed change to the configuration.

## Constants

1. **A constant names a decision, not a value.** The test: if the value changed, would every use
   have to change with it? If two uses could change separately they are two constants, even when
   they share a value today. `","` is three constants here: the separator between the destination
   states of an NFA transition, the one in the name of a subset-construction state, and the one
   between the symbols of an edge label.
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
