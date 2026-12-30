import type { State, Transition } from "../components";
import {
  DOT_ACCEPT_SHAPE,
  DOT_AMPERSAND,
  DOT_ENTITY,
  DOT_IDENTIFIER,
  DOT_INDENT,
  DOT_KEYWORDS,
  DOT_LABEL_SEPARATOR,
  DOT_NUMERAL,
  DOT_RESERVED_PREFIX,
  DOT_START_MARKER,
  DOT_START_SHAPE,
  DOT_STATE_SHAPE,
  EPSILON,
} from "../constants/dot";
import { EMPTY_SYMBOL } from "../constants/symbols";

/*
 * The drawing of an automaton, as DOT text.
 *
 * What it shows:
 * 1. The states that can be reached from the start state, and nothing of the others.
 * 2. An accept state is a double circle, and any other state is a circle. Each names its own shape:
 *    a default (`node [shape=circle]`) applies only to the nodes that come after it.
 * 3. The start state is the one that the arrow from a point leads to. The point is not a state, and
 *    that arrow is the only one without a label.
 * 4. Two states have at most one arrow in each direction. Its label has all the symbols that take
 *    it, sorted and separated by commas. A comma or a backslash inside a symbol has a backslash
 *    before it, the empty string is shown as ε, and a symbol that is itself "ε" is written `\ε`.
 * 5. A state is shown with exactly its own name.
 *
 * How it is written: `toDot` gives the statements, each without any layout around it, and only
 * `formatDot` decides about lines and spaces. A name is bare where DOT allows it and quoted
 * otherwise. In quotes, `"` is written `\"` and `\` is written `\\`.
 */

function quote(text: string): string {
  return `"${text.replace(/[\\"]/g, "\\$&")}"`;
}

function id(name: string): string {
  const bare = DOT_NUMERAL.test(name) || (DOT_IDENTIFIER.test(name) && !DOT_KEYWORDS.has(name.toLowerCase()));
  return bare ? name : quote(name);
}

// Graphviz draws &lt; as <, so the & of such a text is written as &amp;
function literal(text: string): string {
  return text.replace(DOT_ENTITY, DOT_AMPERSAND);
}

function node(name: string, shape: string): string {
  const attributes = [`shape=${shape}`];
  // Without a label Graphviz shows the name, except for these two kinds of name
  const shown = literal(name);
  if (shown !== name || name.startsWith(DOT_RESERVED_PREFIX)) attributes.push(`label=${quote(shown)}`);
  return `${id(name)} [${attributes.join(", ")}]`;
}

function symbolText(symbol: string): string {
  if (symbol === EMPTY_SYMBOL) return EPSILON;
  if (symbol === EPSILON) return "\\" + EPSILON;
  return symbol.replace(/[\\,]/g, "\\$&");
}

// States reachable from the start state: depth first, following each state's destinations in
// the order the transition set first names them
function reachableStates(tfunc: Set<Transition>, start: State): State[] {
  const links = new Map<State, Set<State>>();
  for (const tr of tfunc) {
    const dests = links.get(tr.origin);
    if (dests) dests.add(tr.dest);
    else links.set(tr.origin, new Set([tr.dest]));
  }
  function destinations(state: State): Iterator<State> {
    return (links.get(state) ?? new Set<State>()).values();
  }

  // An explicit stack instead of recursion, so a long chain of states cannot overflow the call stack
  const order: State[] = [start];
  const seen = new Set<State>(order);
  const pending: Array<Iterator<State>> = [destinations(start)];
  for (let current = pending.at(-1); current !== undefined; current = pending.at(-1)) {
    const next = current.next();
    if (next.done) {
      pending.pop();
    } else if (!seen.has(next.value)) {
      seen.add(next.value);
      order.push(next.value);
      pending.push(destinations(next.value));
    }
  }
  return order;
}

interface Edge {
  origin: State;
  dest: State;
  symbols: string[];
}

// One edge for each pair of reachable states, in the order the transition set first joins them
function mergeEdges(tfunc: Set<Transition>, reachable: Set<State>): Edge[] {
  const edges: Edge[] = [];
  const byPair = new Map<State, Map<State, Edge>>();
  for (const tr of tfunc) {
    if (!reachable.has(tr.origin)) continue;

    let byDest = byPair.get(tr.origin);
    if (!byDest) {
      byDest = new Map();
      byPair.set(tr.origin, byDest);
    }
    let edge = byDest.get(tr.dest);
    if (!edge) {
      edge = { origin: tr.origin, dest: tr.dest, symbols: [] };
      byDest.set(tr.dest, edge);
      edges.push(edge);
    }
    edge.symbols.push(symbolText(tr.input));
  }
  return edges;
}

// The point that marks the start state needs a name no state has
function startMarker(states: Set<State>): string {
  const names = new Set<string>();
  for (const state of states) names.add(state.name);

  let marker = DOT_START_MARKER;
  while (names.has(marker)) marker += "_";
  return marker;
}

/** The statements of the drawing, without layout. Reads the automaton and changes nothing in it. */
export function toDot(states: Set<State>, tfunc: Set<Transition>, start: State, accepts: Set<State>): string[] {
  const order = reachableStates(tfunc, start);
  const marker = startMarker(states);
  return [
    "rankdir=LR",
    node(marker, DOT_START_SHAPE),
    ...order.map((state) => node(state.name, accepts.has(state) ? DOT_ACCEPT_SHAPE : DOT_STATE_SHAPE)),
    `${marker} -> ${id(start.name)}`,
    ...mergeEdges(tfunc, new Set(order)).map(
      ({ origin, dest, symbols }) => `${id(origin.name)} -> ${id(dest.name)} [label=${quote(literal(symbols.sort().join(DOT_LABEL_SEPARATOR)))}]`
    ),
  ];
}

/** The text for a reader: one statement on each line. */
export function formatDot(statements: string[]): string {
  return ["digraph fsa {", ...statements.map((statement) => `${DOT_INDENT}${statement};`), "}\n"].join("\n");
}
