/**
 * Dumps every table to a timestamped JSON file under backups/. Run before
 * any risky manual change - it's the safety net Neon's free-tier 6-hour
 * point-in-time restore doesn't give you. Pair with scripts/restore.ts.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { backupFilename, createBackup, describeBackup } from "../src/lib/backup";

const prisma = new PrismaClient();

async function main() {
  const backup = await createBackup(prisma);

  const dir = join(process.cwd(), "backups");
  mkdirSync(dir, { recursive: true });
  const path = join(dir, backupFilename(backup));
  writeFileSync(path, JSON.stringify(backup, null, 2));

  console.log(`Backup written to ${path}`);
  console.log(describeBackup(backup));
}

main()
  .catch((err) => {
    console.error("Backup failed:", err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
