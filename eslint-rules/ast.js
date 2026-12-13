/*
 * Small readers of the syntax tree, shared by the rules in this folder. Node type names, and the
 * value of an expression that can be worked out without running the program (getStaticValue), come
 * from @typescript-eslint/utils; only what it has no helper for is written here.
 */
import { AST_NODE_TYPES } from "@typescript-eslint/utils";

const TYPE_WRAPPERS = new Set([
  AST_NODE_TYPES.TSAsExpression,
  AST_NODE_TYPES.TSSatisfiesExpression,
  AST_NODE_TYPES.TSTypeAssertion,
  AST_NODE_TYPES.TSNonNullExpression,
]);

// The expression inside TypeScript-only wrappers: `["a"] as const` is read as `["a"]`
export const unwrap = (node) => {
  let inner = node;
  while (inner && TYPE_WRAPPERS.has(inner.type)) inner = inner.expression;
  return inner;
};

export const isCollection = (node) => node.type === AST_NODE_TYPES.ArrayExpression || node.type === AST_NODE_TYPES.ObjectExpression;

// The `const` declaration a module-scope statement makes, with or without `export`; null otherwise
export const moduleScopeConst = (statement) => {
  const declaration = statement.type === AST_NODE_TYPES.ExportNamedDeclaration ? statement.declaration : statement;
  return declaration && declaration.kind === "const" ? declaration : null;
};

export const declaredName = (declarator) => (declarator.id.type === AST_NODE_TYPES.Identifier ? declarator.id.name : "(destructured)");
