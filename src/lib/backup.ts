import type { PrismaClient } from "@prisma/client";

/**
 * Everything needed to rebuild the pool, in the shape scripts/restore.ts reads.
 * Sign-in codes are left out (they only live for minutes).
 */
export async function createBackup(prisma: PrismaClient) {
  // One transaction, so a pick saved midway can't leave the tables out of step.
  const [players, teams, gameweeks, fixtures, chipUsages, picks, poolConfigs] = await prisma.$transaction(
    [
      prisma.player.findMany(),
      prisma.team.findMany(),
      prisma.gameweek.findMany(),
      prisma.fixture.findMany(),
      prisma.chipUsage.findMany(),
      prisma.pick.findMany(),
      prisma.poolConfig.findMany(),
    ],
    { isolationLevel: "RepeatableRead" }
  );
  return {
    takenAt: new Date().toISOString(),
    players,
    teams,
    gameweeks,
    fixtures,
    chipUsages,
    picks,
    poolConfigs,
  };
}

export type Backup = Awaited<ReturnType<typeof createBackup>>;

export function backupFilename(backup: Backup): string {
  return `backup-${backup.takenAt.replace(/[:.]/g, "-")}.json`;
}

export function describeBackup(backup: Backup): string {
  return [
    `${backup.players.length} players`,
    `${backup.gameweeks.length} gameweeks`,
    `${backup.fixtures.length} fixtures`,
    `${backup.picks.length} picks`,
    `${backup.chipUsages.length} chips used`,
    `${backup.teams.length} teams`,
  ].join(", ");
}
