/*
 * The project's own ESLint rules. Each has its tests in test/eslint-rule-<name>.spec.js.
 */
import noConstantValue from "./no-constant-value.js";
import noModuleScopeConstant from "./no-module-scope-constant.js";
import requireConstantComment from "./require-constant-comment.js";

export default {
  meta: { name: "local" },
  rules: {
    "no-constant-value": noConstantValue,
    "no-module-scope-constant": noModuleScopeConstant,
    "require-constant-comment": requireConstantComment,
  },
};
