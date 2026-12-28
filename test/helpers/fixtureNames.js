/**
 * The names of the cases in a folder of test data. Each kind of data has its own folder in there,
 * and a case is one file in each of them, all with the case's name. The files are the only list of
 * the cases: a test file generates its tests from the names returned here.
 */
import { readdirSync } from "node:fs";
import { basename, extname, join } from "node:path";

/**
 * @param folder the folder of test data, such as fixtures/digraph
 * @param {Record<string, string>} kinds the folders in it, each with the extension of its files, such as { machines: ".json" }
 * @returns {string[]} the names, sorted. Throws, naming every problem, when a case lacks one of its files,
 * when anything else is in the folder, and when there are no cases.
 */
export function fixtureNames(folder, kinds) {
  const problems = readdirSync(folder)
    .filter((entry) => !Object.hasOwn(kinds, entry))
    .map((entry) => `${entry} is not one of the folders ${Object.keys(kinds).join(", ")}`);

  const names = new Set();
  const found = new Set();
  for (const [kind, extension] of Object.entries(kinds)) {
    for (const file of readdirSync(join(folder, kind))) {
      if (extname(file) === extension) {
        names.add(basename(file, extension));
        found.add(`${kind}/${file}`);
      } else {
        problems.push(`${kind}/${file} is not a ${extension} file`);
      }
    }
  }
  if (names.size === 0) problems.push("there are no cases");

  const sorted = [...names].sort();
  for (const name of sorted) {
    for (const [kind, extension] of Object.entries(kinds)) {
      const file = `${kind}/${name}${extension}`;
      if (!found.has(file)) problems.push(`${file} is missing`);
    }
  }
  if (problems.length > 0) throw new Error(`${folder}: ${problems.join("; ")}`);
  return sorted;
}
