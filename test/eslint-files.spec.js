/**
 * Which files `npm run lint` reads, and what holds in every one of them: no unused variable, no
 * unknown name, and no comment that switches a rule off.
 */
import { assert } from "chai";
import { ESLint } from "eslint";
import { execFileSync } from "node:child_process";

const UNUSED = "@typescript-eslint/no-unused-vars";
const UNKNOWN_NAME = "no-undef";

describe("ESLint: the files outside src/", function () {
  this.timeout(30000);

  const eslint = new ESLint();
  const reportedRules = async (code, filePath) => {
    const [result] = await eslint.lintText(code, { filePath });
    return result.messages.map((message) => message.ruleId);
  };

  it("leaves out no JavaScript or TypeScript file of the repository", async function () {
    const files = execFileSync("git", ["ls-files", "*.js", "*.mjs", "*.cjs", "*.ts"], { encoding: "utf8" }).trim().split("\n");
    assert.include(files, "eslint.config.js");
    const ignored = [];
    for (const file of files) if (await eslint.isPathIgnored(file)) ignored.push(file);
    assert.deepEqual(ignored, []);
  });

  for (const file of ["test/sample.spec.js", "scripts/sample.mjs", "eslint-rules/sample.js", "sample.config.js", "sample.cjs"]) {
    describe(file, function () {
      it("reports an unused variable, unless its name starts with _", async function () {
        assert.deepEqual(await reportedRules("const left = 1;\n", file), [UNUSED]);
        assert.deepEqual(await reportedRules("const _left = 1;\n", file), []);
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
    });
  }

  it("knows mocha's names in the tests only", async function () {
    assert.deepEqual(await reportedRules('describe("a", () => it("b", () => {}));\n', "test/sample.spec.js"), []);
    assert.deepEqual(await reportedRules('it("b", () => {});\n', "scripts/sample.mjs"), [UNKNOWN_NAME]);
  });
});
