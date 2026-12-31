// What JavaScript itself gives an object. The search ends there.
const BUILT_IN = new Set([Object, Function, Array, Set, Map].map((type) => type.prototype));

/**
 * The path of every member that can be reached from an object without calling anything: its own, the inherited ones,
 * and those of each object or function found on the way. An object reached twice is listed in full the first time only.
 */
export function reachableNames(start) {
  const paths = [];
  const seen = new Set();
  const visit = (object, path) => {
    for (let level = object; level !== null && !BUILT_IN.has(level) && !seen.has(level); level = Reflect.getPrototypeOf(level)) {
      seen.add(level);
      for (const key of Reflect.ownKeys(level)) {
        const property = Reflect.getOwnPropertyDescriptor(level, key);
        const at = path === "" ? String(key) : `${path}.${String(key)}`;
        paths.push(at);
        for (const next of [property.value, property.get, property.set]) {
          if (typeof next === "function" || (typeof next === "object" && next !== null)) visit(next, at);
        }
      }
    }
  };
  visit(start, "");
  return paths;
}
