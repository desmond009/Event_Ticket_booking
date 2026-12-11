import jwt, { type SignOptions } from "jsonwebtoken";
import type { Role } from "../domain/user";
import { UnauthenticatedError } from "../domain/errors";

export interface TokenPayload {
  userId: number;
  role: Role;
}

export interface TokenConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
}

/** Issues and verifies the JWTs used as bearer tokens. */
export class TokenService {
  constructor(private readonly config: TokenConfig) {}

  issue(payload: TokenPayload): string {
    return jwt.sign({ role: payload.role }, this.config.jwtSecret, {
      subject: String(payload.userId),
      expiresIn: this.config.jwtExpiresIn as SignOptions["expiresIn"],
    });
  }

  verify(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, this.config.jwtSecret) as jwt.JwtPayload;
      return { userId: Number(decoded.sub), role: decoded.role as Role };
    } catch {
      throw new UnauthenticatedError("Invalid or expired token");
    }
  }
}
