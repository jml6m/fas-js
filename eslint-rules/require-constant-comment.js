/*
 * In the constants folder, every module-scope `const` says what it is for: it has a comment on the
 * line above it. One comment may cover a run of related constants, as long as no blank line breaks
 * the run.
 *
 * The rule can only see that a comment is there. Whether it is true, and whether a constant is
 * being reused for a second purpose because its value happens to match, is for review.
 */
import { declaredName, moduleScopeConst } from "./ast.js";

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Require a comment above every constant in the constants folder" },
    schema: [],
    messages: {
      missing: "'{{name}}' needs a comment on the line above it (or above the run of constants it belongs to) saying what it is for.",
    },
  },
  create(context) {
    const { sourceCode } = context;
    const hasCommentAbove = (statement) => {
      const comment = sourceCode.getCommentsBefore(statement).at(-1);
      return Boolean(comment) && comment.value.trim() !== "" && comment.loc.end.line === statement.loc.start.line - 1;
    };

    return {
      Program(program) {
        // The line the covered run ends on: a constant that starts on the next line belongs to it
        let coveredUntil = null;
        for (const statement of program.body) {
          const declaration = moduleScopeConst(statement);
          if (!declaration) continue;
          const covered = hasCommentAbove(statement) || (coveredUntil !== null && statement.loc.start.line === coveredUntil + 1);
          if (covered) {
            coveredUntil = statement.loc.end.line;
            continue;
          }
          coveredUntil = null;
          for (const declarator of declaration.declarations) {
            context.report({ node: declarator, messageId: "missing", data: { name: declaredName(declarator) } });
          }
        }
      },
    };
  },
};
