import type { NextFunction, Request, Response } from "express";
import { ForbiddenError, UnauthenticatedError } from "../../domain/errors";
import type { TokenPayload, TokenService } from "../../services/tokenService";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: TokenPayload;
    }
  }
}

/** Requires a valid `Authorization: Bearer <jwt>` header and exposes its payload as `req.auth`. */
export const authenticate =
  (tokens: TokenService) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const header = req.headers.authorization ?? "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) {
      throw new UnauthenticatedError();
    }
    req.auth = tokens.verify(token);
    next();
  };

/** Must run after `authenticate`. */
export const requireAdmin = (req: Request, _res: Response, next: NextFunction): void => {
  if (req.auth?.role !== "admin") {
    throw new ForbiddenError("Admin privileges are required");
  }
  next();
};

/** Reads the authenticated user's id; only valid on routes behind `authenticate`. */
export const currentUserId = (req: Request): number => {
  if (!req.auth) throw new UnauthenticatedError();
  return req.auth.userId;
};
