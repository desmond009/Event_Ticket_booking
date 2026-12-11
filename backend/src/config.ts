export interface Config {
  port: number;
  databaseFile: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigin: string;
  staticDir?: string;
}

const DEV_JWT_SECRET = "dev-only-insecure-secret-change-me";

/**
 * Builds runtime configuration from environment variables.
 * Takes the env as a parameter (instead of reading process.env directly) so it is testable.
 */
export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const port = Number(env.PORT ?? 4000);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`Invalid PORT: ${env.PORT}`);
  }
  if (env.NODE_ENV === "production" && !env.JWT_SECRET) {
    throw new Error("JWT_SECRET must be set in production");
  }
  return {
    port,
    databaseFile: env.DATABASE_FILE ?? "./data/events.db",
    jwtSecret: env.JWT_SECRET ?? DEV_JWT_SECRET,
    jwtExpiresIn: env.JWT_EXPIRES_IN ?? "12h",
    corsOrigin: env.CORS_ORIGIN ?? "http://localhost:5173",
    staticDir: env.STATIC_DIR || undefined,
  };
}
