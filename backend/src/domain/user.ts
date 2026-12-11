export type Role = "user" | "admin";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  passwordHash: string;
  createdAt: string;
}

/** The shape of a user that is safe to send to clients. */
export type PublicUser = Pick<User, "id" | "name" | "email" | "role">;

export const toPublicUser = ({ id, name, email, role }: User): PublicUser => ({
  id,
  name,
  email,
  role,
});
