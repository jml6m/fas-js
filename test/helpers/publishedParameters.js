/**
 * The parameters of a package's functions, as its published types state them, and which values fit.
 */
import ts from "typescript";

export const FITS = "fits";
export const WRONG_TYPE = "wrong type";
export const MISSING_FIELD = "missing field";

const isClass = (type) => type.symbol !== undefined && (type.symbol.flags & ts.SymbolFlags.Class) !== 0;

/**
 * Every exported function with its parameters: `{ name, optional, check }`. `check` tells whether a value
 * fits the parameter. A type it doesn't know is an error, so that no parameter is skipped.
 *
 * @param isInstance tells whether a value is a real object of a class: `isInstance(value, className)`
 */
export function publishedParameters(declarationFile, isInstance) {
  const program = ts.createProgram([declarationFile], { strict: true, target: ts.ScriptTarget.ES2022, types: [] });
  const checker = program.getTypeChecker();
  const file = program.getSourceFile(declarationFile);

  const inList = (value, type) => {
    if (!Array.isArray(value)) return WRONG_TYPE;
    // Array.from visits the holes as well
    return Array.from(value, (item) => check(item, type)).find((result) => result !== FITS) ?? FITS;
  };

  const inObject = (value, type) => {
    if (value === null || typeof value !== "object" || Array.isArray(value)) return WRONG_TYPE;
    const fields = type.getProperties();
    if (fields.some((field) => !(field.name in value))) return MISSING_FIELD;
    return fields.map((field) => check(value[field.name], checker.getTypeOfSymbolAtLocation(field, file))).find((result) => result !== FITS) ?? FITS;
  };

  const check = (value, type) => {
    if (type.isUnion()) {
      const results = type.types.map((member) => check(value, member));
      return [FITS, MISSING_FIELD].find((result) => results.includes(result)) ?? WRONG_TYPE;
    }
    const fitsIf = (condition) => (condition ? FITS : WRONG_TYPE);
    if (type.flags & ts.TypeFlags.String) return fitsIf(typeof value === "string");
    if (type.flags & ts.TypeFlags.BooleanLiteral) return fitsIf(typeof value === "boolean" && String(value) === checker.typeToString(type));
    if (type.flags & ts.TypeFlags.Undefined) return fitsIf(value === undefined);
    if (checker.isArrayType(type)) return inList(value, checker.getTypeArguments(type)[0]);
    if (isClass(type)) return fitsIf(isInstance(value, type.symbol.name));
    if (type.symbol?.flags & ts.SymbolFlags.Interface) return inObject(value, type);
    throw new Error(`No rule for the type ${checker.typeToString(type)}`);
  };

  const functions = {};
  for (const exported of checker.getExportsOfModule(checker.getSymbolAtLocation(file))) {
    const signatures = checker.getTypeOfSymbolAtLocation(exported, file).getCallSignatures();
    if (signatures.length !== 1) throw new Error(`${exported.name} has ${signatures.length} signatures, not one`);
    functions[exported.name] = signatures[0].getParameters().map((parameter) => {
      const type = checker.getTypeOfSymbolAtLocation(parameter, file);
      return { name: parameter.name, optional: checker.isOptionalParameter(parameter.valueDeclaration), check: (value) => check(value, type) };
    });
  }
  return functions;
}
