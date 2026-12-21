// Runs on every start (npm start): apply pending migrations, then the idempotent seed.
import { execSync } from "node:child_process";
const run = (cmd) => execSync(cmd, { stdio: "inherit" });
run("npx prisma migrate deploy");
run("node prisma/seed.mjs");
