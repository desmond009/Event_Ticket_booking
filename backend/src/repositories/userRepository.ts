import { queryOne, type Database } from "../db/database";
import type { Role, User } from "../domain/user";

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  created_at: string;
}

const toUser = (row: UserRow): User => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  passwordHash: row.password_hash,
  createdAt: row.created_at,
});

export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
  role?: Role;
}

/** Persistence for users. Emails are stored lower-cased so lookups are case-insensitive. */
export class UserRepository {
  constructor(private readonly db: Database) {}

  create(user: NewUser): User {
    const row = queryOne<UserRow>(
      this.db,
      `INSERT INTO users (name, email, password_hash, role, created_at)
       VALUES (?, ?, ?, ?, ?) RETURNING *`,
      user.name,
      user.email.toLowerCase(),
      user.passwordHash,
      user.role ?? "user",
      new Date().toISOString(),
    )!;
    return toUser(row);
  }

  findByEmail(email: string): User | undefined {
    const row = queryOne<UserRow>(this.db, "SELECT * FROM users WHERE email = ?", email.toLowerCase());
    return row && toUser(row);
  }

  findById(id: number): User | undefined {
    const row = queryOne<UserRow>(this.db, "SELECT * FROM users WHERE id = ?", id);
    return row && toUser(row);
  }
}
