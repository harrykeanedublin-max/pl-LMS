import type { ChipType, Fixture } from "@prisma/client";
import { prisma } from "./db";
import { getRound, type Round } from "./round";
import { computeStandings, rankStandings, type RankedRow } from "./scoring";

/**
 * The league table as everyone may see it at `now`. Picks and chips only count
 * once their gameweek's deadline has passed (or it's locked), the same rule as
 * /picks and /teams, so the table can't give away anyone's choice early.
 */
export async function loadStandings(now = new Date()): Promise<{ round: Round; rows: RankedRow[] }> {
  const revealed = { gameweek: { OR: [{ isLocked: true }, { deadline: { lte: now } }] } };
  const [round, players, picks, fixtures, chipUsages] = await Promise.all([
    getRound(now),
    prisma.player.findMany({ orderBy: { name: "asc" } }),
    prisma.pick.findMany({ where: revealed, include: { team: true } }),
    prisma.fixture.findMany({ where: { played: true } }),
    prisma.chipUsage.findMany({ where: revealed }),
  ]);

  const fixturesByGameweekAndTeam = new Map<string, Fixture>();
  for (const f of fixtures) {
    fixturesByGameweekAndTeam.set(`${f.gameweekId}:${f.homeTeamId}`, f);
    fixturesByGameweekAndTeam.set(`${f.gameweekId}:${f.awayTeamId}`, f);
  }

  const activeChipsByPlayerAndGameweek = new Map<string, Set<ChipType>>();
  const chipsUsedByPlayer = new Map<string, ChipType[]>();
  for (const usage of chipUsages) {
    const key = `${usage.playerId}:${usage.gameweekId}`;
    if (!activeChipsByPlayerAndGameweek.has(key)) activeChipsByPlayerAndGameweek.set(key, new Set());
    activeChipsByPlayerAndGameweek.get(key)!.add(usage.chipType);

    if (!chipsUsedByPlayer.has(usage.playerId)) chipsUsedByPlayer.set(usage.playerId, []);
    chipsUsedByPlayer.get(usage.playerId)!.push(usage.chipType);
  }

  const rows = computeStandings({
    players,
    picks,
    fixturesByGameweekAndTeam,
    activeChipsByPlayerAndGameweek,
    chipsUsedByPlayer,
  });
  return {
    round,
    rows: rankStandings(
      rows,
      // Hidden until predictions close, like picks.
      new Map(players.map((p) => [p.id, round.hasStarted ? p.goalsPrediction : null])),
      round.isComplete ? round.goals : null
    ),
  };
}
