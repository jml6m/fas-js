import eslint from "@eslint/js";
import json from "@eslint/json";
import { defineConfig, includeIgnoreFile } from "eslint/config";
import globals from "globals";
import { fileURLToPath } from "node:url";
import tseslint from "typescript-eslint";

import { constantValues } from "./eslint-rules/constant-values.js";
import local from "./eslint-rules/index.js";

// Where constant values live. Every other file under src/ uses them by name.
const CONSTANTS = "src/constants";
// What src/ uses from the environment it runs in
const ENVIRONMENT = "src/environment.d.ts";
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
  {
    selector: "[declare=true]",
    message: `What src/ uses from the environment is declared in ${ENVIRONMENT} and nowhere else.`,
  },
  {
    // `let name!: string` and `#name!: string`
    selector: "[definite=true]",
    message: "The `!` tells the compiler that this is assigned, and it no longer checks. Assign it where it is declared, or in the constructor.",
  },
];

// How a function in src/public/ takes what a caller passes in: every parameter by its own name, as `unknown`.
// Callers see the types of the signature above it.
const EXPORTED_FUNCTION = ":matches(ExportNamedDeclaration, ExportDefaultDeclaration) > FunctionDeclaration";
const UNCHECKED_PARAMETERS = [
  `${EXPORTED_FUNCTION} > :not(AssignmentPattern).params:not([typeAnnotation.typeAnnotation.type='TSUnknownKeyword'])`,
  `${EXPORTED_FUNCTION} > AssignmentPattern.params:not([left.typeAnnotation.typeAnnotation.type='TSUnknownKeyword'])`,
].map((selector) => ({
  selector,
  message: "A public function takes each parameter as `unknown`, so that one without a check doesn't compile. State the types for callers in a signature above it.",
}));

// The language's own ways to every global of the environment, and to code that is made from text
const AROUND_THE_CHECKS = ["eval", "Function", "globalThis"];

// The comments that switch off Prettier, the coverage measurement, and knip's check for unused exports.
// ESLint's own and markdownlint's have no effect: each has a setting for that (noInlineConfig).
const OFF_SWITCHES = ["prettier-ignore", "c8 ignore", "v8 ignore", "node:coverage", "@public", "@internal", "@beta", "@alias"];

// Values that mean nothing by themselves. The empty string is not one of them here: it is the ε symbol.
const NEUTRAL_VALUES = ["Literal[value=' ']", "Literal[value='\\n']", "Literal[raw='0']", "Literal[raw='1']", "UnaryExpression[operator='-'] > Literal[raw='1']"];

export default defineConfig(
  includeIgnoreFile(fileURLToPath(new URL(".gitignore", import.meta.url)), { gitignoreResolution: true }),
  {
    // Every file with code
    files: ["**/*.{js,mjs,cjs,ts}"],
    extends: [eslint.configs.recommended, tseslint.configs.recommended],
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { ignoreRestSiblings: true }],
      "@typescript-eslint/ban-ts-comment": ["error", { "ts-expect-error": true }],
      "no-warning-comments": ["error", { terms: OFF_SWITCHES, location: "anywhere" }],
    },
  },
  {
    // JSON.parse keeps the last of two keys with the same name and says nothing. A comment is an error here too.
    files: ["**/*.json"],
    plugins: { json },
    language: "json/json",
    extends: ["json/recommended"],
  },
  {
    // npm names the project itself "" there
    files: ["package-lock.json"],
    rules: { "json/no-empty-keys": "off" },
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
    // The files `npm test` gives to Mocha. A test in a file with another name would never run.
    files: ["test/**/*.spec.js"],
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
      // The option adds type guards, such as Array.isArray on a value that is always an array
      "@typescript-eslint/no-unnecessary-condition": ["error", { checkTypePredicates: true }],
      "@typescript-eslint/prefer-readonly": "error",
      "@typescript-eslint/no-extraneous-class": "error",
      "@typescript-eslint/triple-slash-reference": ["error", { lib: "never", path: "never", types: "never" }],
      "no-restricted-globals": [
        "error",
        ...AROUND_THE_CHECKS.map((name) => ({ name, message: `src/ uses the JavaScript language and what ${ENVIRONMENT} declares. This gets around both.` })),
      ],
      // `as const` passes
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "@typescript-eslint/no-non-null-assertion": "error",
    },
  },
  {
    // A finding is fixed, or its rule is changed in this file: a comment switches nothing off
    linterOptions: { noInlineConfig: true },
  },
  {
    files: ["src/**/*.ts"],
    ignores: [`${CONSTANTS}/**`, ENVIRONMENT],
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
    files: ["src/public/**/*.ts"],
    rules: { "no-restricted-syntax": ["error", ...SOURCE_FORM, ...UNCHECKED_PARAMETERS] },
  },
  {
    // An interface in a .d.ts file adds to the language's own types without the word `declare`
    files: ["src/**/*.d.ts"],
    ignores: [ENVIRONMENT],
    rules: { "no-restricted-syntax": ["error", { selector: "Program", message: `${ENVIRONMENT} is the only .d.ts file in src/.` }] },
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
