/*
 * In the constants folder a constant keeps its exact type, so that the compiler knows every member
 * and refuses a misspelled one, and so that nothing can change it.
 *
 * Reported:
 *   - a type annotation (`const CODES: Record<string, string> = ...`): it replaces the exact type,
 *     and with an index signature any member name compiles;
 *   - another type given as a type argument of Object.freeze;
 *   - an array or object that is neither `as const` nor passed to Object.freeze();
 *   - an array or object inside Object.freeze() that holds another one: freeze is shallow, so the
 *     whole literal is written `as const`;
 *   - a Set or Map that is not typed ReadonlySet or ReadonlyMap (the one annotation that is asked for).
 *
 * Another type given with `as` or `<T>` is refused by @typescript-eslint/consistent-type-assertions,
 * which the configuration switches on next to this rule; `as const` passes it. `satisfies` checks a
 * shape without replacing the type, so it is allowed anywhere.
 */
import { AST_NODE_TYPES, ASTUtils } from "@typescript-eslint/utils";

import { declaredName, isCollection, moduleScopeConst } from "./ast.js";

const isFreeze = (node) =>
  node.type === AST_NODE_TYPES.CallExpression &&
  node.callee.type === AST_NODE_TYPES.MemberExpression &&
  node.callee.object.name === "Object" &&
  ASTUtils.getPropertyName(node.callee) === "freeze";
const isSetOrMap = (node) => node.type === AST_NODE_TYPES.NewExpression && (node.callee.name === "Set" || node.callee.name === "Map");

const withoutSatisfies = (node) => {
  let inner = node;
  while (inner.type === AST_NODE_TYPES.TSSatisfiesExpression) inner = inner.expression;
  return inner;
};

const members = (collection) => (collection.type === AST_NODE_TYPES.ArrayExpression ? collection.elements : collection.properties.map((property) => property.value));
const holdsCollection = (collection) => members(collection).some((member) => Boolean(member) && isCollection(withoutSatisfies(member)));

// What is wrong with the value of a constant, as a message id, or null
function fault(init) {
  const value = withoutSatisfies(init);
  if (isCollection(value)) return "changeable";
  if (!isFreeze(value)) return null;
  if (value.typeArguments) return "widened";
  const frozen = value.arguments[0] ? withoutSatisfies(value.arguments[0]) : null;
  return frozen && isCollection(frozen) && holdsCollection(frozen) ? "shallow" : null;
}

const readonlyAnnotation = (declarator) => {
  const annotation = declarator.id.typeAnnotation?.typeAnnotation;
  const name = annotation?.type === AST_NODE_TYPES.TSTypeReference ? annotation.typeName.name : undefined;
  return name === "ReadonlySet" || name === "ReadonlyMap";
};

export default {
  meta: {
    type: "problem",
    docs: { description: "Keep the exact, read-only type of every constant" },
    schema: [],
    messages: {
      annotated:
        "'{{name}}' has a type annotation, which replaces its exact type: a misspelled member would then compile. Remove it, and check the shape with `satisfies` if needed.",
      widened: "'{{name}}' is given another type with a type argument. Remove it, and check the shape with `satisfies` if needed.",
      changeable: "'{{name}}' is an array or object that can be changed. Write `as const` after it, or pass it to Object.freeze().",
      shallow: "'{{name}}' is frozen only at its top level, and it holds another array or object. Write `as const` after the literal.",
      changeableSet: "'{{name}}' is a Set or Map that can be changed. Type it ReadonlySet or ReadonlyMap.",
    },
  },
  create(context) {
    return {
      Program(program) {
        for (const statement of program.body) {
          const declaration = moduleScopeConst(statement);
          if (!declaration) continue;
          for (const declarator of declaration.declarations) {
            if (!declarator.init) continue;
            const report = (messageId) => context.report({ node: declarator, messageId, data: { name: declaredName(declarator) } });

            if (isSetOrMap(withoutSatisfies(declarator.init))) {
              if (!readonlyAnnotation(declarator)) report("changeableSet");
              continue;
            }
            if (declarator.id.typeAnnotation) report("annotated");
            const found = fault(declarator.init);
            if (found) report(found);
          }
        }
      },
    };
  },
};
