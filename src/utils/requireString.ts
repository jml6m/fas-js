// A public string is checked once, where it enters. Callers after this trust the type.
export function requireString(value: unknown): string {
  if (typeof value !== "string") throw new TypeError(String(value));
  return value;
}
