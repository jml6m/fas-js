/*
 * The strings the constants folder declares, for the no-constant-value rule: adding a constant
 * there is enough to stop its value being written out elsewhere.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { AST_NODE_TYPES, ASTUtils } from "@typescript-eslint/utils";
import tseslint from "typescript-eslint";

import { declaredName, moduleScopeConst } from "./ast.js";

const NOT_CHILDREN = new Set(["parent", "loc", "range"]);

/*
 * Every string under a node. Where a string can be worked out from literals alone (`"a" + "b"`),
 * the result counts, not its parts. A string that a method is called on (`" ".repeat(10)`) is an
 * ingredient of the value, not the value.
 */
function* stringsUnder(node, isCallee = false) {
  if (!node || typeof node.type !== "string") return;
  const found = ASTUtils.getStaticValue(node);
  if (typeof found?.value === "string") {
    if (!isCallee) yield found.value;
    return;
  }
  for (const [key, child] of Object.entries(node)) {
    if (NOT_CHILDREN.has(key)) continue;
    const calledOn = node.type === AST_NODE_TYPES.MemberExpression && key === "object";
    for (const item of Array.isArray(child) ? child : [child]) {
      if (item && typeof item === "object") yield* stringsUnder(item, calledOn);
    }
  }
}

/*
 * The strings one constants file declares, as { name, value } in source order: one entry for each
 * string in the value of each module-scope `const`, so a collection gives one entry per string it
 * holds, under the name of the collection.
 */
export function declaredStrings(code) {
  const program = tseslint.parser.parseForESLint(code).ast;
  const found = [];
  for (const statement of program.body) {
    const declaration = moduleScopeConst(statement);
    if (!declaration) continue;
    for (const declarator of declaration.declarations) {
      for (const value of stringsUnder(declarator.init)) found.push({ name: declaredName(declarator), value });
    }
  }
  return found;
}

/*
 * For every string declared in the .ts files of `folder` (a path under `root`, subfolders
 * included): the text that names its constants, such as "A (src/constants/a.ts)" or, for one value
 * with several purposes, "A (src/constants/a.ts) or B (src/constants/b.ts), whichever this is".
 */
export function constantValues(root, folder) {
  const names = new Map();
  const files = readdirSync(path.join(root, folder), { recursive: true })
    .filter((file) => file.endsWith(".ts"))
    .map((file) => path.posix.join(folder, file.split(path.sep).join(path.posix.sep)))
    .sort();

  for (const file of files) {
    for (const { name, value } of declaredStrings(readFileSync(path.join(root, file), "utf8"))) {
      const label = `${name} (${file})`;
      const labels = names.get(value) ?? [];
      if (!labels.includes(label)) names.set(value, [...labels, label]);
    }
  }

  const hints = {};
  for (const [value, labels] of names) {
    hints[value] = labels.length === 1 ? labels[0] : `${labels.slice(0, -1).join(", ")} or ${labels.at(-1)}, whichever this is`;
  }
  return hints;
}
