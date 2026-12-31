/**
 * Reads the finished picture instead of the DOT text: Graphviz places a drawing and writes it as SVG.
 * So a test sees the shapes and the letters that a person sees, whatever the text says.
 *
 * Graphviz places everything for this, which can take minutes for a machine with hundreds of states.
 */
import { readLabel } from "./readDot.js";

const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"' };
// Graphviz writes the second of two spaces as a space that can't be dropped
const letters = (text) =>
  text.replaceAll("&#160;", " ").replace(/&(?:#(\d+)|(\w+));/g, (_, code, name) => (code ? String.fromCodePoint(Number(code)) : NAMED[name]));

// A name with a line break is written as several texts
const shownIn = (svg) => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(([, text]) => letters(text)).join("\n");

/**
 * @returns {{ states: string[], accepts: string[], symbols: string[] }} the names in the circles, the ones
 * in a double circle, and the symbols on the arrows. Throws when a state is not round.
 */
export function readPicture(graphviz, dot) {
  const svg = graphviz.layout(dot, "svg", "dot");
  const picture = { states: [], accepts: [], symbols: [] };
  for (const [, kind, part] of svg.matchAll(/<g id="[^"]*" class="(node|edge)">(.*?)<\/g>/gs)) {
    const shown = shownIn(part);
    if (kind === "edge") {
      if (shown !== "") picture.symbols.push(...readLabel(shown));
      continue;
    }

    const circles = [...part.matchAll(/<ellipse fill="none"[^>]* rx="([\d.]+)" ry="([\d.]+)"/g)];
    if (circles.length === 0) continue; // the start marker is a filled point
    for (const [, width, height] of circles) if (width !== height) throw new Error(`state ${shown} is drawn as an oval`);
    picture.states.push(shown);
    if (circles.length === 2) picture.accepts.push(shown);
  }
  return picture;
}
