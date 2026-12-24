/**
 * What src/ may use from the environment it runs in, next to the globals of the JavaScript language
 * itself (`lib` in tsconfig.json). Node.js, browsers and every other environment the library is for
 * must have it.
 */
declare const console: {
  log(...data: unknown[]): void;
  error(...data: unknown[]): void;
};
