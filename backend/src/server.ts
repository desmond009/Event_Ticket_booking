import "dotenv/config";
import { loadConfig } from "./config";
import { openDatabase } from "./db/database";
import { SystemClock } from "./domain/clock";
import { createApp } from "./http/app";

const config = loadConfig(process.env);
const db = openDatabase(config.databaseFile);
const app = createApp({
  db,
  clock: new SystemClock(),
  auth: { jwtSecret: config.jwtSecret, jwtExpiresIn: config.jwtExpiresIn },
  corsOrigin: config.corsOrigin,
  staticDir: config.staticDir,
});

app.listen(config.port, () => {
  console.log(`🎟️  Event booking API listening on http://localhost:${config.port}`);
});
