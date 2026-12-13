/*
 * A string that has a named constant is not written out again.
 *
 * The option `values` maps each such string to the text that names its constant or constants; the
 * project's configuration reads it from the constants folder (constant-values.js).
 *
 * Reported: the string as a literal, as a template without values, and as the text between or
 * around the values of a template (`${a},${b}` writes "," out).
 *
 * Not reported: the path of an import or export, and a literal type (`type T = "a"`).
 */
import { AST_NODE_TYPES } from "@typescript-eslint/utils";

const MODULE_PATH_PARENTS = new Set([
  AST_NODE_TYPES.ImportDeclaration,
  AST_NODE_TYPES.ExportNamedDeclaration,
  AST_NODE_TYPES.ExportAllDeclaration,
  AST_NODE_TYPES.ImportExpression,
  AST_NODE_TYPES.TSImportType,
  AST_NODE_TYPES.TSExternalModuleReference,
]);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Use the named constant instead of writing its value out" },
    schema: [
      {
        type: "object",
        properties: { values: { type: "object", additionalProperties: { type: "string" } } },
        required: ["values"],
        additionalProperties: false,
      },
    ],
    messages: {
      named: "{{text}} has a named constant: use {{constant}}. If this is another thing that happens to have the same value, give it its own constant there.",
    },
  },
  create(context) {
    const values = new Map(Object.entries(context.options[0].values));
    const check = (node, text) => {
      if (!values.has(text)) return;
      context.report({ node, messageId: "named", data: { text: JSON.stringify(text), constant: values.get(text) } });
    };

    return {
      Literal(node) {
        if (typeof node.value !== "string") return;
        if (MODULE_PATH_PARENTS.has(node.parent.type) || node.parent.type === AST_NODE_TYPES.TSLiteralType) return;
        check(node, node.value);
      },
      TemplateLiteral(node) {
        if (node.parent.type === AST_NODE_TYPES.TSLiteralType) return;
        // Between two values, or before the first or after the last, a template has an empty part that nobody wrote
        const written = node.expressions.length === 0 ? node.quasis : node.quasis.filter((part) => part.value.cooked !== "");
        for (const part of written) check(part, part.value.cooked);
      },
    };
  },
};
