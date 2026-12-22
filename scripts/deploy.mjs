// Runs on every start (npm start): apply pending migrations, then the idempotent seed.
// Migrations must succeed (the schema has to match the code). The seed only imports content,
// so if it fails the site still starts with what is already in the database.
import { execSync } from "node:child_process";
const run = (cmd) => execSync(cmd, { stdio: "inherit" });
run("npx prisma migrate deploy");
try {
  run("node prisma/seed.mjs");
} catch (e) {
  console.error("[deploy] seed failed, starting the site anyway:", e?.message ?? e);
}
