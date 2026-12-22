/** The published files import nothing. Runs in `npm test`, after the build; type-only imports count here. */
module.exports = {
  forbidden: [
    {
      name: "published-files-import-nothing",
      comment: "Whoever installs the package gets these files and nothing else.",
      severity: "error",
      from: {},
      to: {},
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    skipAnalysisNotInRules: true,
  },
};
