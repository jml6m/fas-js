/*
 * A constant value is declared in the constants folder, not at the top of the file that uses it.
 *
 * Reported: a module-scope `const` (with or without `export`) whose value is
 *   - a literal: a string, number, boolean, null, pattern, or a template without values;
 *   - a literal with a sign or another operator in front: `-10`, `!true`;
 *   - a fallback, a choice or a calculation with such a part: `x || "text"`, `flag ? "a" : "b"`, `24 * 60`;
 *   - a collection that holds one, at any depth: `["a"]`, `{ A: "a" }`, `{ A: { code: 1 } }`;
 *   - a call or `new` that is given such a collection: `Object.freeze({ A: "a" })`, `new Set(["a"])`.
 * A TypeScript `enum` at module scope is reported as well: it is a set of literal values.
 *
 * Not reported: `let` and `var` (module state), a function or a class, an empty collection, an
 * object of functions, any other call (`new WeakMap()`), and anything declared inside a function.
 *
 * Where the declaration is decides, not what it is called.
 */
import { declaredName, isLiteral, moduleScopeConst, unwrap } from "./ast.js";

const holdsConstant = (collection) =>
  collection.type === "ArrayExpression"
    ? collection.elements.some((element) => element && isConstantValue(element))
    : collection.properties.some((property) => property.type === "Property" && isConstantValue(property.value));

const isCollection = (node) => node.type === "ArrayExpression" || node.type === "ObjectExpression";

function isConstantValue(node) {
  const value = unwrap(node);
  if (!value) return false;
  if (isLiteral(value)) return true;
  if (value.type === "UnaryExpression") return isConstantValue(value.argument);
  if (value.type === "LogicalExpression" || value.type === "BinaryExpression") return isConstantValue(value.left) || isConstantValue(value.right);
  if (value.type === "ConditionalExpression") return isConstantValue(value.consequent) || isConstantValue(value.alternate);
  if (isCollection(value)) return holdsConstant(value);
  if (value.type === "CallExpression" || value.type === "NewExpression") {
    return value.arguments.some((argument) => {
      const given = unwrap(argument);
      return Boolean(given) && isCollection(given) && holdsConstant(given);
    });
  }
  return false;
}

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Keep constant values in the constants folder" },
    schema: [{ type: "object", properties: { home: { type: "string" } }, required: ["home"], additionalProperties: false }],
    messages: {
      constant: "'{{name}}' is a constant value. Declare it in {{home}} with a comment saying what it is for, and import it here.",
    },
  },
  create(context) {
    const { home } = context.options[0];
    const report = (node, name) => context.report({ node, messageId: "constant", data: { name, home } });

    return {
      Program(program) {
        for (const statement of program.body) {
          const declared = statement.type === "ExportNamedDeclaration" ? statement.declaration : statement;
          if (declared && declared.type === "TSEnumDeclaration") report(declared, declared.id.name);

          const declaration = moduleScopeConst(statement);
          if (!declaration) continue;
          for (const declarator of declaration.declarations) {
            if (isConstantValue(declarator.init)) report(declarator, declaredName(declarator));
          }
        }
      },
    };
  },
};
