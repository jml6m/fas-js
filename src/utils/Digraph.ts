import type { State, Transition } from "../components";
import { DOT_IDENTIFIER, DOT_INDENT, DOT_KEYWORDS, DOT_LABEL_SEPARATOR, DOT_NUMERAL, DOT_START_MARKER, EPSILON } from "../constants/dot";
import { EMPTY_SYMBOL } from "../constants/symbols";

/*
 * DOT text for an automaton: the states that can be reached from the start state, a point that
 * marks the start state, and one edge for each pair of states, labelled with the symbols that
 * take it.
 *
 * A state name is written bare where DOT allows it and quoted otherwise. In a quoted name or a
 * label, `"` is written `\"` and `\` is written `\\`. In a label the symbols are sorted and
 * separated by commas: a comma or a backslash inside a symbol has a backslash before it, the
 * empty string is shown as ε, and a symbol that is itself "ε" is written `\ε`.
 */

function quote(text: string): string {
  return `"${text.replace(/[\\"]/g, "\\$&")}"`;
}

// String(): JavaScript callers can pass names and symbols that are not strings, numbers for example
function id(name: string): string {
  const text = String(name);
  const bare = DOT_NUMERAL.test(text) || (DOT_IDENTIFIER.test(text) && !DOT_KEYWORDS.has(text.toLowerCase()));
  return bare ? text : quote(text);
}

function symbolText(symbol: string): string {
  const text = String(symbol);
  if (text === EMPTY_SYMBOL) return EPSILON;
  if (text === EPSILON) return "\\" + EPSILON;
  return text.replace(/[\\,]/g, "\\$&");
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
  while (pending.length > 0) {
    const current = pending[pending.length - 1];
    if (current === undefined) break;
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

// Reads the automaton and changes nothing in it
export function toDot(states: Set<State>, tfunc: Set<Transition>, start: State, accepts: Set<State>): string {
  const order = reachableStates(tfunc, start);
  const marker = startMarker(states);

  const nodeLines = order.map(state => (accepts.has(state) ? `${id(state.name)} [shape = doublecircle];` : id(state.name)));
  const edgeLines = mergeEdges(tfunc, new Set(order)).map(
    edge => `${id(edge.origin.name)} -> ${id(edge.dest.name)} [ label = ${quote(edge.symbols.sort().join(DOT_LABEL_SEPARATOR))} ];`
  );

  return [
    "digraph fsa {",
    DOT_INDENT + nodeLines.join("\n\t"),
    DOT_INDENT + "rankdir=LR;",
    DOT_INDENT + `node [shape = point ]; ${marker};`,
    DOT_INDENT + "node [shape = circle];",
    DOT_INDENT + `${marker} -> ${id(start.name)};`,
    DOT_INDENT + edgeLines.join("\n\t"),
    "      }",
    "      ",
  ].join("\n");
}
