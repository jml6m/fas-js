import eslint from "@eslint/js";
import { defineConfig, includeIgnoreFile } from "eslint/config";
import { fileURLToPath } from "node:url";
import tseslint from "typescript-eslint";

import { constantValues } from "./eslint-rules/constant-values.js";
import local from "./eslint-rules/index.js";

// Where constant values live. Every other file under src/ uses them by name.
const CONSTANTS = "src/constants";
const ROOT = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(
  includeIgnoreFile(fileURLToPath(new URL(".gitignore", import.meta.url)), { gitignoreResolution: true }),
  {
    ignores: ["demo/**/vendor/**", "dist/**"],
  },
  eslint.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ["src/**/*.ts"],
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      // Cap source file size (ESLint docs default 300; 400 fits this focused lib).
      "max-lines": ["error", { max: 400, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    // A finding is fixed, or its rule is changed in this file: no eslint-disable comments
    linterOptions: { noInlineConfig: true },
  },
  {
    files: ["src/**/*.ts"],
    ignores: [`${CONSTANTS}/**`],
    plugins: { local },
    rules: {
      "@typescript-eslint/no-magic-numbers": ["error", { ignore: [0, 1, -1], ignoreArrayIndexes: true, enforceConst: true }],
      "local/no-module-scope-constant": ["error", { home: `${CONSTANTS}/` }],
      // Read from the folder, so a new constant needs no change here
      "local/no-constant-value": ["error", { values: constantValues(ROOT, CONSTANTS) }],
    },
  },
  {
    files: [`${CONSTANTS}/**/*.ts`],
    plugins: { local },
    rules: {
      "local/require-constant-comment": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector: "ImportDeclaration[source.value!=/^\\.\\//]",
          message: "A constants file imports only from another constants file, so that every module can import it.",
        },
        {
          // The folder is left out of coverage, so it holds values only
          selector: ":matches(FunctionDeclaration, FunctionExpression, ArrowFunctionExpression, ClassDeclaration, ClassExpression)",
          message: "A constants file holds values, not logic: a function or a class belongs in another module.",
        },
      ],
    },
  }
);
