import { backupFilename, createBackup, describeBackup } from "./backup";
import { prisma } from "./db";
import { sendBackupEmail } from "./email";

/** Emails a full backup to the app's own Gmail account. Returns a summary of what's in it. */
export async function emailBackup(): Promise<string> {
  const backup = await createBackup(prisma);
  const summary = describeBackup(backup);
  // Passcode hashes don't belong in an inbox. Everyone can get back in by email
  // without them; an admin only needs to set their fallback passcode again.
  const players = backup.players.map((p) => ({ ...p, passcodeHash: null }));
  await sendBackupEmail({
    filename: backupFilename(backup),
    content: JSON.stringify({ ...backup, players }, null, 2),
    takenAt: new Date(backup.takenAt),
    summary,
  });
  return summary;
}
