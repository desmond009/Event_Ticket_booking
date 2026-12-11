import type { Database } from "../db/database";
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
    const row = this.db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?) RETURNING *`,
      )
      .get(
        user.name,
        user.email.toLowerCase(),
        user.passwordHash,
        user.role ?? "user",
        new Date().toISOString(),
      ) as unknown as UserRow;
    return toUser(row);
  }

  findByEmail(email: string): User | undefined {
    const row = this.db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(email.toLowerCase()) as unknown as UserRow | undefined;
    return row && toUser(row);
  }

  findById(id: number): User | undefined {
    const row = this.db.prepare("SELECT * FROM users WHERE id = ?").get(id) as unknown as
      | UserRow
      | undefined;
    return row && toUser(row);
  }
}
