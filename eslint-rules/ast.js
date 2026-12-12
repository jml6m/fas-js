/*
 * Small readers of the syntax tree, shared by the rules in this folder.
 */

const TYPE_WRAPPERS = new Set(["TSAsExpression", "TSSatisfiesExpression", "TSTypeAssertion", "TSNonNullExpression"]);

// The expression inside TypeScript-only wrappers: `["a"] as const` is read as `["a"]`
export const unwrap = (node) => {
  let inner = node;
  while (inner && TYPE_WRAPPERS.has(inner.type)) inner = inner.expression;
  return inner;
};

// A string, number, boolean, null, bigint or pattern, or a template that has no values in it
export const isLiteral = (node) => Boolean(node) && (node.type === "Literal" || (node.type === "TemplateLiteral" && node.expressions.length === 0));

// The text of a string literal or of a template without values; undefined for anything else
export const stringValue = (node) => {
  if (!node) return undefined;
  if (node.type === "Literal") return typeof node.value === "string" ? node.value : undefined;
  if (node.type === "TemplateLiteral" && node.expressions.length === 0) return node.quasis[0].value.cooked;
  return undefined;
};

// The `const` declaration a module-scope statement makes, with or without `export`; null otherwise
export const moduleScopeConst = (statement) => {
  const declaration = statement.type === "ExportNamedDeclaration" ? statement.declaration : statement;
  return declaration && declaration.type === "VariableDeclaration" && declaration.kind === "const" ? declaration : null;
};

export const declaredName = (declarator) => (declarator.id.type === "Identifier" ? declarator.id.name : "(destructured)");
