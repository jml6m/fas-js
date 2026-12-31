/**
 * ESLint with the project's real configuration, for linting sample text as if it were a file
 * under src/. The samples are never files on disk, so the compiler is told to take these
 * paths as they come. It keeps one set of such paths for the whole run, which is why every spec
 * that lints samples gets its linter here.
 */
import { ESLint } from "eslint";

export const SOURCE_FILE = "src/utils/Sample.ts";
export const PUBLIC_FILE = "src/public/sample.ts";
export const CONSTANTS_FILE = "src/constants/sample.ts";
export const DECLARATIONS_FILE = "src/utils/sample.d.ts";

export function sampleLinter() {
  const samples = [SOURCE_FILE, PUBLIC_FILE, CONSTANTS_FILE, DECLARATIONS_FILE];
  return new ESLint({
    overrideConfig: [{ files: samples, languageOptions: { parserOptions: { projectService: { allowDefaultProject: samples } } } }],
  });
}
