/**
 * Removes the link that JavaScript puts on every object of a class, `object.constructor`. Without it, a caller who
 * holds the object can't get to the class. Called in the class itself, so that no object exists before it.
 */
export function hideClass(type: { readonly prototype: object }): void {
  Reflect.deleteProperty(type.prototype, "constructor");
}
