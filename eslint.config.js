import eslint from "@eslint/js";
import { defineConfig, includeIgnoreFile } from "eslint/config";
import globals from "globals";
import { fileURLToPath } from "node:url";
import tseslint from "typescript-eslint";

import { constantValues } from "./eslint-rules/constant-values.js";
import local from "./eslint-rules/index.js";

// Where constant values live. Every other file under src/ uses them by name.
const CONSTANTS = "src/constants";
const ROOT = fileURLToPath(new URL(".", import.meta.url));

// A value brought into a constants file from outside the folder: imported, re-exported, or run for its side effects
const OUTSIDE = "[source.value!=/^\\.\\//]";
const OUTSIDE_VALUES = [
  `ImportDeclaration[importKind!='type']${OUTSIDE} > :matches(ImportDefaultSpecifier, ImportNamespaceSpecifier, ImportSpecifier[importKind!='type'])`,
  `ImportDeclaration[specifiers.length=0]${OUTSIDE}`,
  `ExportNamedDeclaration[source][exportKind!='type']${OUTSIDE} > ExportSpecifier[exportKind!='type']`,
  `ExportAllDeclaration[exportKind!='type']${OUTSIDE}`,
];

// The generic classes src/ constructs. `const x: Set<T> = new Set<T>()` states the type twice, and no built-in rule reports it.
const TYPE_STATED_TWICE = ["Set", "Map"].flatMap((name) => [
  `VariableDeclarator[id.typeAnnotation.typeAnnotation.typeName.name='${name}'][init.callee.name='${name}'][init.typeArguments]`,
  `PropertyDefinition[typeAnnotation.typeAnnotation.typeName.name='${name}'][value.callee.name='${name}'][value.typeArguments]`,
]);

// How every file under src/ is written, where no built-in rule reports the other form
const SOURCE_FORM = [
  {
    selector:
      ":matches(Program, Program > ExportNamedDeclaration) > VariableDeclaration > VariableDeclarator > CallExpression.init[callee.type=/^(Arrow)?FunctionExpression$/]",
    message: "A module already has its own scope: declare what this function returns at the top level, without the function around it.",
  },
  ...TYPE_STATED_TWICE.map((selector) => ({
    selector,
    message: "The type is written twice. Leave the annotation out: the constructor already states it.",
  })),
  {
    selector: ":matches(ImportSpecifier[importKind='type'], ExportSpecifier[exportKind='type'])",
    message: "Types are imported and exported in a statement of their own: `import type { A }`, not `import { type A }`.",
  },
  {
    // A constructor has no # form
    selector: "[accessibility='private']:not([kind='constructor'])",
    message: "A private member is written with #, not `private`: only the compiler checks `private`, so a JavaScript caller can read and change it.",
  },
  {
    selector: "ImportExpression[source.type!='Literal']",
    message: "Write the path of an import() as a plain string: the import checks can't see a path that is computed.",
  },
];

// Values that mean nothing by themselves. The empty string is not one of them here: it is the ε symbol.
const NEUTRAL_VALUES = ["Literal[value=' ']", "Literal[value='\\n']", "Literal[raw='0']", "Literal[raw='1']", "UnaryExpression[operator='-'] > Literal[raw='1']"];

export default defineConfig(
  includeIgnoreFile(fileURLToPath(new URL(".gitignore", import.meta.url)), { gitignoreResolution: true }),
  {
    ignores: ["dist/**"],
  },
  eslint.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
  {
    // What runs on Node. The compiler decides which globals the TypeScript files may use.
    files: ["**/*.{js,mjs}"],
    languageOptions: { globals: globals.nodeBuiltin },
  },
  {
    files: ["**/*.cjs"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["test/**/*.js"],
    languageOptions: { globals: globals.mocha },
  },
  {
    files: ["src/**/*.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports", fixStyle: "separate-type-imports" }],
      // Cap source file size (ESLint docs default 300; 400 fits this focused lib).
      "max-lines": ["error", { max: 400, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    // Rules that read the types, and the style rules: how src/ is written (style-guide.md)
    files: ["src/**/*.ts"],
    extends: [tseslint.configs.recommendedTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: ROOT } },
    rules: {
      "func-style": ["error", "declaration", { allowTypeAnnotation: true }],
      eqeqeq: ["error", "always", { null: "ignore" }],
      "@typescript-eslint/explicit-module-boundary-types": "error",
      "@typescript-eslint/array-type": ["error", { default: "array-simple" }],
      "@typescript-eslint/no-unnecessary-condition": "error",
      "@typescript-eslint/prefer-readonly": "error",
      "@typescript-eslint/no-extraneous-class": "error",
      // `as const` passes
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "@typescript-eslint/no-non-null-assertion": "error",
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
      "no-restricted-syntax": ["error", ...SOURCE_FORM],
    },
  },
  {
    files: [`${CONSTANTS}/**/*.ts`],
    plugins: { local },
    rules: {
      "local/require-constant-comment": "error",
      "local/exact-constant-type": "error",
      // A value is UPPER_CASE. An enum-like object is PascalCase, and its members are UPPER_CASE.
      "@typescript-eslint/naming-convention": [
        "error",
        { selector: "variable", format: ["UPPER_CASE", "PascalCase"] },
        { selector: "objectLiteralProperty", format: ["UPPER_CASE"] },
      ],
      "no-restricted-syntax": [
        "error",
        ...SOURCE_FORM,
        ...["Program > VariableDeclaration", "Program > ExportNamedDeclaration > VariableDeclaration"].map((declaration) => ({
          selector: `${declaration} > VariableDeclarator[id.name=/^[A-Z][a-z0-9]/]:not(:has(ObjectExpression))`,
          message: "A PascalCase name is for an enum-like object. A value that is not one is named in UPPER_CASE.",
        })),
        ...OUTSIDE_VALUES.map((selector) => ({
          selector,
          message: "A constants file takes values only from another constants file, so that every module can import it. A type may come from anywhere.",
        })),
        ...NEUTRAL_VALUES.map((selector) => ({
          selector: `Program > ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > ${selector}`,
          message: "A space, a line break, 0, 1 and -1 are neutral values, not decisions: write them where they are used.",
        })),
        {
          // The folder is left out of coverage, so it holds values only
          selector: ":matches(FunctionDeclaration, FunctionExpression, ArrowFunctionExpression, ClassDeclaration, ClassExpression)",
          message: "A constants file holds values, not logic: a function or a class belongs in another module.",
        },
      ],
    },
  }
);
