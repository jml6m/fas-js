/**
 * A wider look at the tools, run by hand with `npm run audit:imports`: the rules of
 * .dependency-cruiser.cjs as warnings, on first-party code and everything it imports,
 * type-only imports included. It never fails.
 */
const { forbidden } = require("./.dependency-cruiser.cjs");

module.exports = {
  forbidden: forbidden.map((rule) => ({ ...rule, severity: "warn" })),
  options: {
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    // How a package's own files are found: through its exports map, then its entry fields
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
      mainFields: ["module", "main", "types", "typings"],
    },
    skipAnalysisNotInRules: true,
  },
};
