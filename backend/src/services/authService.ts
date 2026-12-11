import { ConflictError, UnauthenticatedError } from "../domain/errors";
import { toPublicUser, type PublicUser } from "../domain/user";
import type { UserRepository } from "../repositories/userRepository";
import { hashPassword, verifyPassword } from "./passwordHasher";
import type { TokenService } from "./tokenService";

export interface AuthResult {
  token: string;
  user: PublicUser;
}

/** Registration, login and current-user lookup. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: TokenService,
  ) {}

  /** Public registration always creates a regular user; admins are provisioned separately. */
  async register(input: { name: string; email: string; password: string }): Promise<AuthResult> {
    if (this.users.findByEmail(input.email)) {
      throw new ConflictError("EMAIL_TAKEN", "An account with this email already exists");
    }
    const user = this.users.create({
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      role: "user",
    });
    return this.authResultFor(user);
  }

  /** Same error for unknown email and wrong password, so accounts can't be enumerated. */
  async login(input: { email: string; password: string }): Promise<AuthResult> {
    const user = this.users.findByEmail(input.email);
    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      throw new UnauthenticatedError("Invalid email or password", "INVALID_CREDENTIALS");
    }
    return this.authResultFor(user);
  }

  getUser(userId: number): PublicUser {
    const user = this.users.findById(userId);
    if (!user) throw new UnauthenticatedError("Account no longer exists");
    return toPublicUser(user);
  }

  private authResultFor(user: Parameters<typeof toPublicUser>[0]): AuthResult {
    return {
      token: this.tokens.issue({ userId: user.id, role: user.role }),
      user: toPublicUser(user),
    };
  }
}
