/**
 * Reads the DOT text generateDigraph() returns back into a machine definition, using Graphviz
 * itself as the parser. Tests use it to check that the text is valid DOT and shows the machine
 * they expect. The reader's own tests are in digraph-reader.spec.js, and the Graphviz output it
 * depends on is tested in digraph-graphviz.spec.js.
 */

// In a quoted name or a label, a backslash is written twice
const unescape = (text) => text.replace(/\\\\/g, "\\");

/** The symbols of an edge label: comma separated, with `\` before a literal comma, backslash or ε. */
export function readLabel(label) {
  const text = unescape(label);
  const symbols = [];
  let symbol = "";
  let escaped = false;
  const end = () => {
    symbols.push(symbol === "ε" && !escaped ? "" : symbol);
    symbol = "";
    escaped = false;
  };
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\\") {
      if (i + 1 === text.length) throw new Error(`a label ends in a backslash with nothing after it: ${text}`);
      symbol += text[++i];
      escaped = true;
    } else if (text[i] === ",") {
      end();
    } else {
      symbol += text[i];
    }
  }
  end();
  return symbols;
}

/**
 * @param graph the object Graphviz writes for a DOT text in its "dot_json" format
 * @returns {{ states: string[], start: string, accepts: string[], transitions: { from: string, to: string, input: string }[] }}
 * Throws unless the graph has one start marker with one edge.
 */
export function readGraph(graph) {
  const nodes = graph.objects ?? [];
  const edges = graph.edges ?? [];
  const name = (index) => unescape(nodes[index].name);

  const markers = nodes.filter((node) => node.shape === "point");
  if (markers.length !== 1) throw new Error(`expected one start marker, found ${markers.length}`);
  const marker = markers[0]._gvid;

  const fromMarker = edges.filter((edge) => edge.tail === marker);
  if (fromMarker.length !== 1) throw new Error(`expected one edge from the start marker, found ${fromMarker.length}`);

  const transitions = [];
  for (const edge of edges) {
    if (edge.tail === marker) continue;
    for (const input of readLabel(edge.label)) {
      transitions.push({ from: name(edge.tail), to: name(edge.head), input });
    }
  }

  return {
    states: nodes.filter((node) => node._gvid !== marker).map((node) => unescape(node.name)),
    start: name(fromMarker[0].head),
    accepts: nodes.filter((node) => node.shape === "doublecircle").map((node) => unescape(node.name)),
    transitions,
  };
}

/**
 * @param graphviz a loaded Graphviz from @hpcc-js/wasm-graphviz
 * @returns the object Graphviz writes for the text in its "dot_json" format. Throws when Graphviz rejects the text.
 *
 * The "nop2" layout places nothing, so Graphviz only reads the text. Placing the states of a large
 * machine can take minutes, and the tests don't use the positions.
 */
export function parseDot(graphviz, dot) {
  return JSON.parse(graphviz.layout(dot, "dot_json", "nop2"));
}

/** The machine a DOT text shows, as Graphviz reads it. */
export function readDot(graphviz, dot) {
  return readGraph(parseDot(graphviz, dot));
}
