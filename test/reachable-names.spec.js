import { assert } from "chai";

import { reachableNames } from "./helpers/reachableNames";

const OF_A_CLASS = ["length", "name", "prototype"];

describe("the list of everything reachable from an object", function () {
  it("has its fields, whether or not a loop shows them", function () {
    const object = Object.defineProperty({ shown: 1 }, "hidden", { value: 2 });
    assert.sameMembers(reachableNames(object), ["shown", "hidden"]);
  });

  it("has a member named by a symbol", function () {
    assert.deepEqual(reachableNames({ [Symbol("mark")]: 1 }), ["Symbol(mark)"]);
  });

  it("goes into objects and lists, and stops at what JavaScript gives them", function () {
    assert.sameMembers(reachableNames({ inner: { list: ["a"] } }), ["inner", "inner.list", "inner.list.0", "inner.list.length"]);
  });

  it("has what is inherited, the class, its base class and their static members", function () {
    class Base {
      static make() {}
      inherited() {}
    }
    class Derived extends Base {
      own() {}
    }
    const names = reachableNames(new Derived());
    assert.includeMembers(names, ["own", "constructor", "constructor.make", "constructor.prototype.inherited"]);
    assert.includeMembers(
      names,
      OF_A_CLASS.map((name) => `constructor.${name}`)
    );
  });

  it("goes into the functions of a getter and a setter without calling them", function () {
    const object = {
      get value() {
        throw new Error("called");
      },
      set value(_) {
        throw new Error("called");
      },
    };
    assert.sameMembers(reachableNames(object), ["value", "value.length", "value.name", "value.length", "value.name"]);
  });

  it("ends when objects refer to each other", function () {
    const first = {};
    first.second = { first };
    assert.deepEqual(reachableNames(first), ["second", "second.first"]);
  });
});
