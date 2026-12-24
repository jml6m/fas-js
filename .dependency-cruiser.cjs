/** What src/ may import. Runs in `npm test`, on every import that is still there after TypeScript compiles a file. */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      comment: "Two modules that import each other load in an order nobody chose. Move the shared code to a module of its own.",
      severity: "error",
      from: {},
      to: { circular: true },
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
      comment: "The library has no runtime dependencies and works in Node.js, browsers and any other JavaScript environment: no package and no Node built-in.",
      severity: "error",
      from: { path: "^src/" },
      to: { pathNot: "^src/" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    // Type-only imports are erased, so they can't form a cycle at run time
    tsPreCompilationDeps: false,
    tsConfig: { fileName: "tsconfig.json" },
    skipAnalysisNotInRules: true,
  },
};
