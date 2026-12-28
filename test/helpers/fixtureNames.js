/**
 * The names of the cases in a folder of test data, where each case is one file for each extension,
 * all with the case's name. The folder is the only list of the cases: a test file generates its
 * tests from the names returned here.
 */
import { readdirSync } from "node:fs";
import { basename, extname } from "node:path";

/**
 * @param folder a folder with nothing in it but the cases
 * @param {string[]} extensions what each case has a file for, such as [".json", ".dot"]
 * @returns {string[]} the names, sorted. Throws, naming every problem, when a case lacks one of its files,
 * when something else is in the folder, and when the folder is empty.
 */
export function fixtureNames(folder, extensions) {
  const files = readdirSync(folder).sort();
  const names = [...new Set(files.filter((file) => extensions.includes(extname(file))).map((file) => basename(file, extname(file))))];

  const problems = [
    ...files.filter((file) => !extensions.includes(extname(file))).map((file) => `${file} is not a ${extensions.join(" or ")} file`),
    ...names
      .flatMap((name) => extensions.map((extension) => name + extension))
      .filter((file) => !files.includes(file))
      .map((file) => `${file} is missing`),
  ];
  if (names.length === 0) problems.push("there are no cases");
  if (problems.length > 0) throw new Error(`${folder}: ${problems.join("; ")}`);
  return names;
}
