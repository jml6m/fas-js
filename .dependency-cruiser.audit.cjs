/**
 * A wider look at every import, by hand (`npm run audit:imports`) or from the Actions tab (Import audit):
 * the rules of .dependency-cruiser.cjs on first-party code and everything it imports, type-only imports
 * included. It never fails. A finding in this repository is a warning; one inside a package is information.
 */
const { forbidden } = require("./.dependency-cruiser.cjs");

const inThisRepository = forbidden.map((rule) => ({ ...rule, severity: "warn", from: { ...rule.from, pathNot: "node_modules" } }));

const inPackages = forbidden
  .filter((rule) => rule.from.path === undefined)
  .map((rule) => ({
    ...rule,
    name: `${rule.name}-in-a-package`,
    comment: "Inside an installed package. Nothing to change in this repository.",
    severity: "info",
    from: { path: "node_modules" },
  }));

module.exports = {
  forbidden: [...inThisRepository, ...inPackages],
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
