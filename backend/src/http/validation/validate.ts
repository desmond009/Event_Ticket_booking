import type { z } from "zod";
import { ValidationError } from "../../domain/errors";

/**
 * Parses untrusted input with a Zod schema, converting failures into a
 * ValidationError with one `{ field, message }` entry per problem.
 */
export function validate<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;
  const details = result.error.issues.map((issue) => ({
    field: issue.path.join(".") || "body",
    message: issue.message,
  }));
  throw new ValidationError("Request validation failed", details);
}
