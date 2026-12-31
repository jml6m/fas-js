/**
 * The states a word leads to, found by following every path through the transitions of a definition.
 * The library moves from one set of states to the next instead, so a mistake there isn't repeated here.
 *
 * @param {{ from: string, to: string, input: string }[]} transitions as createFSA() gets them
 * @param {string[]} word its symbols
 * @returns {string[]} every state at the end of a path that reads the whole word, once each
 */
export function statesAfter(transitions, start, word) {
  const ends = new Set();
  const seen = new Set();
  const open = [{ state: start, read: 0 }];
  while (open.length > 0) {
    const { state, read } = open.pop();
    const place = `${read} ${state}`;
    if (seen.has(place)) continue;
    seen.add(place);

    if (read === word.length) ends.add(state);
    for (const { from, to, input } of transitions) {
      if (from !== state || (input !== "" && input !== word[read])) continue;
      for (const next of to.split(",")) open.push({ state: next, read: input === "" ? read : read + 1 });
    }
  }
  return [...ends];
}
