/**
 * Which files `npm run lint` reads, and what holds in every one of them: no unused variable, no
 * unknown name, and no comment that switches a check off.
 */
import { assert } from "chai";
import { ESLint } from "eslint";
import { execFileSync } from "node:child_process";

const UNUSED = "@typescript-eslint/no-unused-vars";
const UNKNOWN_NAME = "no-undef";
const OFF_SWITCH = "no-warning-comments";
const RESTRICTED_SYNTAX = "no-restricted-syntax";
const PUBLIC = "src/public/";

const trackedFiles = (...patterns) =>
  execFileSync("git", ["ls-files", ...patterns], { encoding: "utf8" })
    .trim()
    .split("\n");

describe("ESLint: the files in src/", function () {
  this.timeout(30000);

  const eslint = new ESLint();
  const rulesOf = async (file) => (await eslint.calculateConfigForFile(file)).rules;

  it("have the same rules, except the constants, the public functions and the one file that declares what comes from outside", async function () {
    const files = trackedFiles("src/*.ts").filter((file) => !file.startsWith("src/constants/") && file !== "src/environment.d.ts");
    const expected = await rulesOf("src/modules.ts");
    assert.isAbove(files.length, 1);
    for (const file of files.filter((file) => !file.startsWith(PUBLIC))) assert.deepEqual(await rulesOf(file), expected, file);
  });

  it("have those rules in src/public/ as well, and one more: how a public function takes its parameters", async function () {
    const files = trackedFiles(`${PUBLIC}*.ts`);
    const { [RESTRICTED_SYNTAX]: common, ...others } = await rulesOf("src/modules.ts");
    assert.isAbove(files.length, 1);
    for (const file of files) {
      const { [RESTRICTED_SYNTAX]: here, ...rest } = await rulesOf(file);
      assert.deepEqual(rest, others, file);
      assert.deepEqual(here.slice(0, common.length), common, file);
      const added = here.slice(common.length).map(({ message }) => message);
      assert.isNotEmpty(added, file);
      for (const message of added) assert.match(message, /^A public function takes each parameter as `unknown`/, file);
    }
  });
});

describe("ESLint: the JSON files", function () {
  this.timeout(30000);

  const eslint = new ESLint();
  const reportedRules = async (text, filePath) => {
    const [result] = await eslint.lintText(text, { filePath });
    return result.messages.map((message) => message.ruleId);
  };

  it("leaves out none of the repository, whatever its folder", async function () {
    const files = trackedFiles("*.json");
    for (const file of ["package.json", "package-lock.json", "tsconfig.json", ".prettierrc.json", ".github/PROTECTED_FILES.json"]) assert.include(files, file);
    for (const file of files) assert.include(Object.keys((await eslint.calculateConfigForFile(file))?.rules ?? {}), "json/no-duplicate-keys", file);
  });

  for (const file of ["package.json", "package-lock.json", "tsconfig.json", "test/fixtures/words/machines/sample.json"]) {
    it(`reports a key that is there twice, a number that JSON.parse changes, and a comment in ${file}`, async function () {
      assert.deepEqual(await reportedRules('{ "a": 1, "b": 2 }\n', file), []);
      assert.deepEqual(await reportedRules('{ "a": 1, "a": 2 }\n', file), ["json/no-duplicate-keys"]);
      assert.deepEqual(await reportedRules('{ "a": 9007199254740993 }\n', file), ["json/no-unsafe-values"]);
      assert.deepEqual(await reportedRules('{ "a": 1 } // eslint-disable-line\n', file), [null]);
    });
  }
});

describe("ESLint: the files outside src/", function () {
  this.timeout(30000);

  const eslint = new ESLint();
  const reportedRules = async (code, filePath) => {
    const [result] = await eslint.lintText(code, { filePath });
    return result.messages.map((message) => message.ruleId);
  };

  it("leaves out no JavaScript or TypeScript file of the repository", async function () {
    const files = trackedFiles("*.js", "*.mjs", "*.cjs", "*.ts");
    assert.include(files, "eslint.config.js");
    const ignored = [];
    for (const file of files) if (await eslint.isPathIgnored(file)) ignored.push(file);
    assert.deepEqual(ignored, []);
  });

  for (const file of ["test/sample.spec.js", "scripts/sample.mjs", "eslint-rules/sample.js", "sample.config.js", "sample.cjs"]) {
    describe(file, function () {
      it("reports an unused variable, whatever its name", async function () {
        assert.deepEqual(await reportedRules("const left = 1;\n", file), [UNUSED]);
        assert.deepEqual(await reportedRules("const _left = 1;\n", file), [UNUSED]);
      });

      it("knows the names Node provides, and reports others", async function () {
        assert.deepEqual(await reportedRules("console.log(process.argv);\n", file), []);
        assert.deepEqual(await reportedRules("window.close();\n", file), [UNKNOWN_NAME]);
      });

      it("does not let a comment switch a rule off", async function () {
        const [result] = await eslint.lintText("const left = 1; // eslint-disable-line\n", { filePath: file });
        assert.sameMembers(
          result.messages.map((message) => message.ruleId),
          [null, UNUSED]
        );
        assert.isTrue(result.messages.some((message) => message.message.includes("noInlineConfig")));
      });

      it("reports a comment that switches off another tool", async function () {
        const comments = ["// prettier-ignore", "/* c8 ignore next */", "/* v8 ignore start */", "/* node:coverage disable */", "/**\n * Text.\n * @public\n */"];
        for (const comment of comments) {
          assert.deepEqual(await reportedRules(`${comment}\nconsole.log(1);\n`, file), [OFF_SWITCH], comment);
        }
      });
    });
  }

  it("knows Mocha's names only in the files that npm test runs", async function () {
    const code = 'it("b", () => {});\n';
    assert.deepEqual(await reportedRules(code, "test/sample.spec.js"), []);
    for (const file of ["test/sample.test.js", "test/sample.spec.mjs", "test/helpers/sample.js", "scripts/sample.mjs"]) {
      assert.deepEqual(await reportedRules(code, file), [UNKNOWN_NAME], file);
    }
  });
});
