/** What src/ may import, types included. Runs in `npm test`. */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      comment: "Two modules that import each other load in an order nobody chose. Move the shared code to a module of its own.",
      severity: "error",
      from: {},
      // An import of a type is erased, so a cycle through one never exists at run time
      to: { circular: true, viaOnly: { dependencyTypesNot: ["type-only"] } },
    },
    {
      name: "not-to-unresolvable",
      comment: "An import that can't be resolved has no place in the graph, so a cycle through it would go unseen.",
      severity: "error",
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: "src-imports-only-src",
      comment:
        "The library has no runtime dependencies and works in Node.js, browsers and any other JavaScript environment: no package and no Node built-in. Any other kind of file in src/ (.js, .mts, .json) is refused too: the lint rules for src/ read only .ts files.",
      severity: "error",
      from: { path: "^src/" },
      to: { pathNot: "^src/.+\\.ts$" },
    },
    {
      name: "public-functions-are-for-callers",
      comment:
        "src/public/ holds the public functions, and only src/modules.ts uses them, to export them: a public function checks what a caller passes in, and then calls the code behind it. Code in src/ calls that code directly, also in src/public/, so a public function always means a call from outside.",
      severity: "error",
      from: { path: "^src/", pathNot: "^src/modules\\.ts$" },
      to: { path: "^src/(public/|modules\\.ts$)" },
    },
    {
      name: "input-is-checked-once",
      comment: "src/input/ checks what a caller passes in. Only a public function does that: the code behind it trusts its types.",
      severity: "error",
      from: { path: "^src/", pathNot: "^src/(public|input)/" },
      to: { path: "^src/input/" },
    },
    {
      name: "modules-exports-only-public",
      comment: "What the package exports has to check what it is given, so it comes from src/public/.",
      severity: "error",
      from: { path: "^src/modules\\.ts$" },
      to: { pathNot: "^src/public/" },
    },
    {
      name: "core-knows-only-numbers",
      comment: "In src/core/ a state and a symbol are numbers. Names, states and transitions stay outside it.",
      severity: "error",
      from: { path: "^src/core/" },
      to: { pathNot: "^src/core/" },
    },
    {
      name: "callers-get-names",
      comment:
        "What a caller sees has names, so numbers stay with the code that runs machines. NumberedMachine.ts translates between the two: a new algorithm goes into src/engine/ and uses it.",
      severity: "error",
      from: { path: "^src/", pathNot: "^src/(core/|engine/|automata/NumberedMachine\\.ts$)" },
      to: { path: "^src/core/" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    // Read the source as it is written: type-only imports are in it, and gone once it is compiled
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    skipAnalysisNotInRules: true,
  },
};
