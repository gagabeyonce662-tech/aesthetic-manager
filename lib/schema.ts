import type { Field } from "./types";

export function parseFieldsFromSchema(schema: unknown): Field[] {
  if (Array.isArray(schema)) {
    return schema.filter(isField);
  }
  if (
    schema &&
    typeof schema === "object" &&
    "fields" in schema &&
    Array.isArray((schema as { fields: unknown }).fields)
  ) {
    return (schema as { fields: unknown[] }).fields.filter(isField);
  }
  return [];
}

function isField(x: unknown): x is Field {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.key === "string" &&
    typeof o.label === "string" &&
    (o.type === "text" ||
      o.type === "textarea" ||
      o.type === "select" ||
      o.type === "array")
  );
}
