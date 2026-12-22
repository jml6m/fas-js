/**
 * The error catalog keeps its exact type: the compiler knows every code name, so a misspelled one
 * does not compile, and no code can be reassigned. Each sample is compiled in memory with the
 * project's own compiler options, as if it were a file under src/utils/. All samples go through
 * one run of the compiler.
 */
import { assert } from "chai";
import path from "node:path";
import ts from "typescript";

const ROOT = path.resolve(import.meta.dirname, "..");
const SAMPLE_FOLDER = path.join(ROOT, "src", "utils");
const IMPORT = 'import { ErrorCode } from "../constants/errors";\n';

// TypeScript's own numbers for the diagnostics expected below
const NO_SUCH_PROPERTY = 2339;
const NO_SUCH_PROPERTY_DID_YOU_MEAN = 2551;
const NO_SUCH_KEY = 7053;
const READ_ONLY_PROPERTY = 2540;
const NOT_ASSIGNABLE = 2322;
const INDEX_SIGNATURE_ACCESS = 4111;
const NOT_ERASABLE = 1294;

// name -> [source text, the diagnostics the compiler must give for it]
const SAMPLES = {
  existingCode: [`${IMPORT}export const code: string = ErrorCode.DUPLICATE_STATE_NAMES;\n`, []],
  misspelledCode: [`${IMPORT}export const code: string = ErrorCode.DUPLICATE_STATE_NAME;\n`, [NO_SUCH_PROPERTY_DID_YOU_MEAN]],
  unknownCode: [`${IMPORT}export const code: string = ErrorCode.NO_SUCH_CODE;\n`, [NO_SUCH_PROPERTY]],
  unknownCodeInBrackets: [`${IMPORT}export const code: string = ErrorCode["NO_SUCH_CODE"];\n`, [NO_SUCH_KEY]],
  rightText: [`${IMPORT}export const code: "E-002" = ErrorCode.DUPLICATE_STATE_NAMES;\n`, []],
  wrongText: [`${IMPORT}export const code: "E-001" = ErrorCode.DUPLICATE_STATE_NAMES;\n`, [NOT_ASSIGNABLE]],
  assignment: [`${IMPORT}ErrorCode.DUPLICATE_STATE_NAMES = "E-999";\nexport {};\n`, [READ_ONLY_PROPERTY]],
  addedCode: [`${IMPORT}ErrorCode.ADDED_LATER = "E-999";\nexport {};\n`, [NO_SUCH_PROPERTY]],
  widenedCatalog: ['const Widened: Readonly<Record<string, string>> = { FIRST: "E-001" };\nexport const code = Widened.FIRST;\n', [INDEX_SIGNATURE_ACCESS]],
  widenedCatalogByKey: ['const Widened: Readonly<Record<string, string>> = { FIRST: "E-001" };\nexport const code: string = Widened["FIRST"];\n', [NOT_ASSIGNABLE]],
  anEnum: ["export enum Level { Low, High }\n", [NOT_ERASABLE]],
};

const sampleFile = (name) => path.join(SAMPLE_FOLDER, `CatalogSample_${name}.ts`);

function compilerOptions() {
  const { config } = ts.readConfigFile(path.join(ROOT, "tsconfig.json"), ts.sys.readFile);
  return ts.parseJsonConfigFileContent(config, ts.sys, ROOT).options;
}

// One program over every sample; returns name -> diagnostic numbers
function compileSamples() {
  const sources = new Map(Object.entries(SAMPLES).map(([name, [code]]) => [sampleFile(name), code]));
  const options = { ...compilerOptions(), noEmit: true };
  const host = ts.createCompilerHost(options);
  const readSource = host.getSourceFile.bind(host);
  const exists = host.fileExists.bind(host);
  host.getSourceFile = (fileName, languageVersion, ...rest) => {
    const code = sources.get(path.resolve(fileName));
    return code === undefined ? readSource(fileName, languageVersion, ...rest) : ts.createSourceFile(fileName, code, languageVersion, true);
  };
  host.fileExists = (fileName) => sources.has(path.resolve(fileName)) || exists(fileName);

  const program = ts.createProgram([...sources.keys()], options, host);
  const found = {};
  for (const name of Object.keys(SAMPLES)) {
    found[name] = ts.getPreEmitDiagnostics(program, program.getSourceFile(sampleFile(name))).map((diagnostic) => diagnostic.code);
  }
  return found;
}

describe("The error catalog's type", function () {
  let found;

  before(function () {
    this.timeout(120000);
    found = compileSamples();
  });

  const expectSample = (name) => assert.deepEqual(found[name], SAMPLES[name][1]);

  it("compiles a code that exists", function () {
    expectSample("existingCode");
  });

  it("does not compile a code name that is misspelled", function () {
    expectSample("misspelledCode");
  });

  it("does not compile a code name that does not exist, with a dot or with brackets", function () {
    expectSample("unknownCode");
    expectSample("unknownCodeInBrackets");
  });

  it("knows the text of each code", function () {
    expectSample("rightText");
    expectSample("wrongText");
  });

  it("does not compile an assignment to a code", function () {
    expectSample("assignment");
  });

  it("does not compile a new code added from outside", function () {
    expectSample("addedCode");
  });

  it("is frozen when the library runs, as well", async function () {
    const { ErrorCode } = await import("../src/constants/errors");
    assert.isTrue(Object.isFrozen(ErrorCode));
  });

  describe("the compiler options that guard constants", function () {
    it("are switched on in tsconfig.json", function () {
      const options = compilerOptions();
      assert.isTrue(options.noPropertyAccessFromIndexSignature);
      assert.isTrue(options.noUncheckedIndexedAccess);
      assert.isTrue(options.erasableSyntaxOnly);
      assert.isTrue(options.strict);
    });

    it("make a catalog that lost its member names fail to compile where a member is read with a dot", function () {
      expectSample("widenedCatalog");
    });

    it("make a member read by key from such a catalog possibly missing", function () {
      expectSample("widenedCatalogByKey");
    });

    it("refuse an enum", function () {
      expectSample("anEnum");
    });
  });
});
