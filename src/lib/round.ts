import { prisma } from "./db";

export const MAX_GOALS_PREDICTION = 1500;

export interface Round {
  firstGameweek: number;
  lastGameweek: number;
  /** When sign-ups and goals predictions close. Null until the round's gameweeks exist. */
  startsAt: Date | null;
  /** True once the first gameweek's deadline has passed (or an admin locked it). */
  hasStarted: boolean;
  matches: number;
  /** Goals in the round's matches played so far. */
  goals: number;
  /** True once every match in the round has a result, which is when ties get settled. */
  isComplete: boolean;
}

/**
 * Where the current round stands. A match belongs to the gameweek it was first
 * scheduled in, so one postponed from before the round never counts here, and
 * one postponed within it always does.
 */
export async function getRound(now = new Date()): Promise<Round> {
  const config = await prisma.poolConfig.findUnique({ where: { id: "singleton" } });
  const firstGameweek = config?.firstGameweek ?? 1;
  const numGameweeks = config?.numGameweeks ?? 19;
  const lastGameweek = firstGameweek + numGameweeks - 1;

  const gameweeks = await prisma.gameweek.findMany({
    where: { number: { gte: firstGameweek, lte: lastGameweek } },
    orderBy: { number: "asc" },
    include: { fixtures: { select: { played: true, homeGoals: true, awayGoals: true } } },
  });
  const first = gameweeks[0];
  const fixtures = gameweeks.flatMap((gw) => gw.fixtures);

  return {
    firstGameweek,
    lastGameweek,
    startsAt: first?.deadline ?? null,
    hasStarted: first ? first.isLocked || first.deadline.getTime() <= now.getTime() : false,
    matches: fixtures.length,
    goals: fixtures.reduce((sum, f) => sum + (f.played ? (f.homeGoals ?? 0) + (f.awayGoals ?? 0) : 0), 0),
    isComplete:
      gameweeks.at(-1)?.number === lastGameweek &&
      gameweeks.every((gw) => gw.fixtures.length > 0) &&
      fixtures.every((f) => f.played),
  };
}
