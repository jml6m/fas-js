/**
 * Returns `value` when it has exactly these fields. A misspelled field in a file of test data is then
 * an error. Without this, the test would run on `undefined`, or ignore what the file says.
 *
 * @param where names the value in the message, such as "machines/symbols.json: definition"
 */
export function requireFields(value, where, required, optional = []) {
  const missing = required.filter((field) => !Object.hasOwn(value, field));
  const unknown = Object.keys(value).filter((field) => ![...required, ...optional].includes(field));
  if (missing.length > 0) throw new Error(`${where} has no ${missing.join(", ")}`);
  if (unknown.length > 0) throw new Error(`${where} has an unknown field: ${unknown.join(", ")}`);
  return value;
}
