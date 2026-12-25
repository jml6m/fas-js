/**
 * What src/ may use from the environment it runs in, next to the globals of the JavaScript language
 * itself (`lib` in tsconfig.json). Node.js, browsers and every other environment the library is for
 * must have it. The compiler reports this declaration as a duplicate when Node.js or browser types are
 * loaded as well, so the limit in tsconfig.json (`lib` and `types`) can't be dropped unnoticed.
 */
declare const console: {
  log(...data: unknown[]): void;
  error(...data: unknown[]): void;
};
