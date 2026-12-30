/**
 * Reads the DOT text generateDigraph() returns back into a machine definition, using Graphviz as
 * the parser. So the tests can compare a drawing with the machine it shows.
 *
 * The rules of a drawing are listed in src/utils/Digraph.ts. A text that breaks one of them is
 * refused, also when the machine could still be recognised: a state in another shape, an attribute
 * that a drawing never has, or a second arrow between the same two states.
 *
 * The reader's own tests are in digraph-reader.spec.js, and the Graphviz output it depends on is
 * tested in digraph-graphviz.spec.js.
 */
import { DOT_ACCEPT_SHAPE, DOT_LABEL_SEPARATOR, DOT_START_SHAPE, DOT_STATE_SHAPE, EPSILON } from "../../src/constants/dot";

// What Graphviz says about a drawing as a whole
const GRAPH = { name: "fsa", directed: true, strict: false, rankdir: "LR", _subgraph_cnt: 0 };

// "bb" is the size of the picture, "_gvid" the number of a node or an edge
const GRAPH_KEYS = [...Object.keys(GRAPH), "bb", "objects", "edges"];
const NODE_KEYS = ["_gvid", "name", "label", "shape"];
const EDGE_KEYS = ["_gvid", "tail", "head", "label"];

// The label of a node that has none of its own: Graphviz shows the name
const OWN_NAME = "\\N";

function refuseOthers(thing, keys, what) {
  const others = Object.keys(thing).filter((key) => !keys.includes(key));
  if (others.length > 0) throw new Error(`${what} has something a drawing never has: ${others.join(", ")}`);
}

/** The text that Graphviz shows for a name or a label. In its JSON a backslash is written twice. */
export function shownText(text) {
  if (/&(?!amp;)#?\w*;/.test(text)) throw new Error(`Graphviz shows another character for a part of ${text}`);
  return text.replaceAll("&amp;", "&").replaceAll("\\\\", "\\");
}

function shownName({ name, label }) {
  if (label !== OWN_NAME) return shownText(label);
  if (name.startsWith("%")) throw new Error(`Graphviz replaced the name of a state with ${name}`);
  return shownText(name);
}

/** The symbols of the label that an edge shows: sorted, comma separated, with `\` before a literal comma, backslash or ε. */
export function readLabel(text) {
  const symbols = [];
  let symbol = "";
  let escaped = false;
  let from = 0;
  let previous = "";
  const end = (to) => {
    const written = text.slice(from, to);
    if (written === "") throw new Error(`a label has nothing where a symbol should be: "${text}"`);
    if (written <= previous) throw new Error(`the symbols of a label are not sorted, or one is there twice: "${text}"`);
    previous = written;
    from = to + 1;
    symbols.push(symbol === EPSILON && !escaped ? "" : symbol);
    symbol = "";
    escaped = false;
  };

  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\\") {
      if (i + 1 === text.length) throw new Error(`a label ends in a backslash with nothing after it: ${text}`);
      symbol += text[++i];
      escaped = true;
    } else if (text[i] === DOT_LABEL_SEPARATOR) {
      end(i);
    } else {
      symbol += text[i];
    }
  }
  end(text.length);
  return symbols;
}

/**
 * @param graph Graphviz's JSON for one graph
 * @returns {{ states: string[], start: string, accepts: string[], transitions: { from: string, to: string, input: string }[] }}
 * the machine the drawing shows: one transition for each symbol of an edge
 */
export function readGraph(graph) {
  refuseOthers(graph, GRAPH_KEYS, "the drawing");
  for (const [key, value] of Object.entries(GRAPH)) {
    if (graph[key] !== value) throw new Error(`expected ${key} to be ${value}, found ${graph[key]}`);
  }

  const { objects: nodes = [], edges = [] } = graph;
  const markers = nodes.filter((node) => node.shape === DOT_START_SHAPE);
  if (markers.length !== 1) throw new Error(`expected one start marker, found ${markers.length}`);
  const [marker] = markers;
  refuseOthers(marker, NODE_KEYS, "the start marker");

  const names = new Map();
  const accepts = [];
  for (const node of nodes) {
    if (node === marker) continue;
    const name = shownName(node);
    refuseOthers(node, NODE_KEYS, `state ${name}`);
    if (node.shape === DOT_ACCEPT_SHAPE) accepts.push(name);
    else if (node.shape !== DOT_STATE_SHAPE) throw new Error(`state ${name} is neither a circle nor a double circle: ${node.shape || "no shape"}`);
    names.set(node._gvid, name);
  }

  const starts = [];
  const transitions = [];
  const pairs = new Set();
  for (const edge of edges) {
    const to = names.get(edge.head);
    if (to === undefined) throw new Error("an arrow leads to the start marker");
    if (edge.tail === marker._gvid) {
      if (edge.label) throw new Error(`the start arrow has a label: ${edge.label}`);
      refuseOthers(edge, EDGE_KEYS, "the start arrow");
      starts.push(to);
      continue;
    }

    const from = names.get(edge.tail);
    const arrow = `the arrow from ${from} to ${to}`;
    refuseOthers(edge, EDGE_KEYS, arrow);
    const pair = `${edge.tail} ${edge.head}`;
    if (pairs.has(pair)) throw new Error(`${arrow} is there twice`);
    pairs.add(pair);
    if (!edge.label) throw new Error(`${arrow} has no label`);
    for (const input of readLabel(shownText(edge.label))) transitions.push({ from, to, input });
  }
  if (starts.length !== 1) throw new Error(`expected one arrow from the start marker, found ${starts.length}`);

  return { states: [...names.values()], start: starts[0], accepts, transitions };
}

/** Graphviz's JSON for a DOT text. "nop2" places nothing: Graphviz only reads the text. */
export function parseDot(graphviz, dot) {
  return JSON.parse(graphviz.layout(dot, "dot_json", "nop2"));
}

/** The machine a DOT text shows. Throws when Graphviz can't read the text or it isn't a drawing of a machine. */
export function readDot(graphviz, dot) {
  return readGraph(parseDot(graphviz, dot));
}
