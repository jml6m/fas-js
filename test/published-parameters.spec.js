import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { assert } from "chai";

import { FITS, MISSING_FIELD, publishedParameters, WRONG_TYPE } from "./helpers/publishedParameters.js";

const TYPES = `
interface Point { x: string; y: string }
declare class Machine { #own: string }
declare function draw(name: string, points: Point | readonly Point[], machine: Machine, filled?: boolean): void;
declare function name(names: string | string[]): string;
export { draw, name };
`;

describe("the parameters in a file of published types", function () {
  this.timeout(30_000);
  let folder, parameters;
  const real = {};

  const read = (text) => {
    const file = join(folder, "index.d.ts");
    writeFileSync(file, text);
    return publishedParameters(file, (value, name) => name === "Machine" && value === real);
  };
  const results = (parameter, list) => list.map((value) => parameter.check(value));

  before(function () {
    folder = mkdtempSync(join(tmpdir(), "fas-js-parameters-"));
    parameters = read(TYPES);
  });

  after(function () {
    rmSync(folder, { recursive: true, force: true });
  });

  it("are listed for each exported function, in order", function () {
    assert.deepEqual(Object.keys(parameters), ["draw", "name"]);
    assert.deepEqual(
      parameters.draw.map(({ name, optional }) => [name, optional]),
      [
        ["name", false],
        ["points", false],
        ["machine", false],
        ["filled", true],
      ]
    );
  });

  it("take a string, and no String object", function () {
    assert.deepEqual(results(parameters.draw[0], ["", "a", new String("a"), 1, undefined]), [FITS, FITS, WRONG_TYPE, WRONG_TYPE, WRONG_TYPE]);
  });

  it("take true, false and undefined for an optional flag, and not their names", function () {
    assert.deepEqual(results(parameters.draw[3], [true, false, undefined, "true", 0, null]), [FITS, FITS, FITS, WRONG_TYPE, WRONG_TYPE, WRONG_TYPE]);
  });

  it("take one value or a list, and look at every item and hole", function () {
    assert.deepEqual(results(parameters.name[0], ["a", [], ["a", "b"], ["a", 1], Array(1)]), [FITS, FITS, FITS, WRONG_TYPE, WRONG_TYPE]);
  });

  it("tell a missing field from one with a wrong type, also in a list", function () {
    const point = { x: "1", y: "2" };
    const cases = [point, [point], { x: "1" }, [point, {}], { x: "1", y: 2 }, [{ x: "1", y: 2 }], null, () => {}];
    assert.deepEqual(results(parameters.draw[1], cases), [FITS, FITS, MISSING_FIELD, MISSING_FIELD, WRONG_TYPE, WRONG_TYPE, WRONG_TYPE, WRONG_TYPE]);
  });

  it("take only a real object of a class", function () {
    assert.deepEqual(results(parameters.draw[2], [real, {}]), [FITS, WRONG_TYPE]);
  });

  it("are refused when a type has no rule, or a function has several signatures", function () {
    const [size] = read("export declare function grow(size: number): void;").grow;
    assert.throws(() => size.check(1), "No rule for the type number");
    assert.throws(() => read("export declare function f(a: string): void;\nexport declare function f(a: boolean): void;"), "f has 2 signatures");
  });
});
