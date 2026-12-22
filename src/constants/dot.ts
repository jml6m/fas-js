/*
 * The DOT text generateDigraph() writes.
 */

// How the empty symbol is shown on an edge label
export const EPSILON = "ε";

// Between the symbols on one edge label. A comma inside a symbol is escaped.
export const DOT_LABEL_SEPARATOR = ",";

// The name of the point that marks the start state, lengthened while a state has that name
export const DOT_START_MARKER = "qi";

// What each statement inside the graph starts with
export const DOT_INDENT = " ".repeat(10);

// DOT reads these as keywords in any letter case, so a state with one of these names is quoted
export const DOT_KEYWORDS: ReadonlySet<string> = new Set(["node", "edge", "graph", "digraph", "subgraph", "strict"]);

// The two unquoted forms DOT accepts for a name. Non-ASCII characters are allowed in the first.
export const DOT_IDENTIFIER = /^[A-Za-z_\u0080-\u{10FFFF}][\w\u0080-\u{10FFFF}]*$/u;
export const DOT_NUMERAL = /^-?(\.[0-9]+|[0-9]+(\.[0-9]*)?)$/;
