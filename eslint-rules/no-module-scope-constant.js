/*
 * A constant value is declared in the constants folder, not at the top of the file that uses it.
 *
 * Reported: a module-scope `const` (with or without `export`) whose value is
 *   - a literal: a string, number, boolean, null, pattern, or a template without values;
 *   - worked out from literals alone: `-10`, `!true`, `24 * 60`;
 *   - a fallback, a choice or a calculation with such a part: `x || "text"`, `flag ? "a" : "b"`, `"q" + n`;
 *   - a collection that holds one, at any depth: `["a"]`, `{ A: "a" }`, `{ A: { code: 1 } }`;
 *   - a call or `new` that is given such a collection: `Object.freeze({ A: "a" })`, `new Set(["a"])`.
 *
 * Not reported: `let` and `var` (module state), a function or a class, an empty collection, an
 * object of functions, any other call (`new WeakMap()`), and anything declared inside a function.
 *
 * Where the declaration is decides, not what it is called.
 */
import { AST_NODE_TYPES, ASTUtils } from "@typescript-eslint/utils";

import { declaredName, isCollection, moduleScopeConst, unwrap } from "./ast.js";

// A spread (`...others`) has no value of its own, and a hole in an array is null: neither is a constant
const holdsConstant = (collection) =>
  (collection.type === AST_NODE_TYPES.ArrayExpression ? collection.elements : collection.properties.map((property) => property.value)).some(isConstantValue);

function isConstantValue(node) {
  const value = unwrap(node);
  if (!value) return false;
  // A collection is asked about its members, so that an empty one, or one of functions, is not a constant
  if (isCollection(value)) return holdsConstant(value);
  if (ASTUtils.getStaticValue(value)) return true;
  if (value.type === AST_NODE_TYPES.LogicalExpression || value.type === AST_NODE_TYPES.BinaryExpression) {
    return isConstantValue(value.left) || isConstantValue(value.right);
  }
  if (value.type === AST_NODE_TYPES.ConditionalExpression) return isConstantValue(value.consequent) || isConstantValue(value.alternate);
  if (value.type === AST_NODE_TYPES.CallExpression || value.type === AST_NODE_TYPES.NewExpression) {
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
