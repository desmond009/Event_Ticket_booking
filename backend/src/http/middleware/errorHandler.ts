import type { NextFunction, Request, Response } from "express";
import { AppError, NotFoundError } from "../../domain/errors";

export const notFoundHandler = (req: Request): never => {
  throw new NotFoundError(`Route ${req.method} ${req.path} not found`);
};

/** Converts any thrown error into the API's standard JSON error envelope. */
export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  // Express identifies error middleware by its four-argument signature.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void => {
  if (err instanceof AppError) {
    res.status(err.status).json({
      error: { code: err.code, message: err.message, ...(err.details && { details: err.details }) },
    });
    return;
  }
  if (isBodyParseError(err)) {
    res.status(400).json({ error: { code: "INVALID_JSON", message: "Malformed JSON body" } });
    return;
  }
  console.error(err);
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } });
};

const isBodyParseError = (err: unknown): boolean =>
  typeof err === "object" && err !== null && (err as { type?: string }).type === "entity.parse.failed";
