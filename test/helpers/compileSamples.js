/**
 * Compiles sample text in memory with the project's own tsconfig.json, as if each sample were a file
 * under src/utils/, next to the real files of src/. All samples of one call share a compiler run.
 */
import path from "node:path";
import ts from "typescript";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const SAMPLE_FOLDER = path.join(ROOT, "src", "utils");

const sampleFile = (name) => path.join(SAMPLE_FOLDER, `CompiledSample_${name}.ts`);

function projectConfig() {
  const { config } = ts.readConfigFile(path.join(ROOT, "tsconfig.json"), ts.sys.readFile);
  return ts.parseJsonConfigFileContent(config, ts.sys, ROOT);
}

export function compilerOptions() {
  return projectConfig().options;
}

/** Takes name -> source text; returns name -> the numbers of the compiler's diagnostics for it. */
export function compileSamples(samples) {
  const sources = new Map(Object.entries(samples).map(([name, code]) => [sampleFile(name), code]));
  const project = projectConfig();
  const options = { ...project.options, noEmit: true };
  const host = ts.createCompilerHost(options);
  const readSource = host.getSourceFile.bind(host);
  const exists = host.fileExists.bind(host);
  host.getSourceFile = (fileName, languageVersion, ...rest) => {
    const code = sources.get(path.resolve(fileName));
    return code === undefined ? readSource(fileName, languageVersion, ...rest) : ts.createSourceFile(fileName, code, languageVersion, true);
  };
  host.fileExists = (fileName) => sources.has(path.resolve(fileName)) || exists(fileName);

  const program = ts.createProgram([...project.fileNames, ...sources.keys()], options, host);
  const found = {};
  for (const name of Object.keys(samples)) {
    found[name] = ts.getPreEmitDiagnostics(program, program.getSourceFile(sampleFile(name))).map((diagnostic) => diagnostic.code);
  }
  return found;
}
