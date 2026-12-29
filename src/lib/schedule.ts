/** Picks stay open until 30 minutes before the first match of a gameweek's main block kicks off. */
const DEADLINE_BUFFER_MS = 30 * 60 * 1000;

/**
 * How far from the middle of a gameweek a match can be and still belong to its
 * main block. A normal round runs Friday to Monday or Tuesday to Thursday, so
 * everything sits well within 60 hours of the median kickoff.
 */
const MAIN_BLOCK_MS = 60 * 60 * 60 * 1000;

/**
 * The median kickoff. Unlike the first or last, it stays put when a few matches
 * are moved weeks away (e.g. for a cup final).
 */
function middleOf(kickoffs: Date[]): number | null {
  if (kickoffs.length === 0) return null;
  const times = kickoffs.map((k) => k.getTime()).sort((a, b) => a - b);
  return times[Math.floor(times.length / 2)];
}

/**
 * Pick deadline for a gameweek: 30 minutes before the first kickoff of its main
 * block. Matches brought forward to well before the rest are ignored, otherwise
 * one rearranged match would close the whole gameweek weeks early.
 */
export function deadlineFor(kickoffs: Date[]): Date | null {
  const middle = middleOf(kickoffs);
  if (middle === null) return null;
  const mainBlock = kickoffs.map((k) => k.getTime()).filter((t) => t >= middle - MAIN_BLOCK_MS);
  return new Date(Math.min(...mainBlock) - DEADLINE_BUFFER_MS);
}

/** Splits out the matches that have been moved well before or well after the rest of their gameweek. */
export function findMovedFixtures<T extends { kickoff: Date | null }>(
  fixtures: T[]
): { early: T[]; late: T[] } {
  const middle = middleOf(fixtures.flatMap((f) => (f.kickoff ? [f.kickoff] : [])));
  if (middle === null) return { early: [], late: [] };
  return {
    early: fixtures.filter((f) => f.kickoff && f.kickoff.getTime() < middle - MAIN_BLOCK_MS),
    late: fixtures.filter((f) => f.kickoff && f.kickoff.getTime() > middle + MAIN_BLOCK_MS),
  };
}

/**
 * Teams whose match in this gameweek has already started. While picks are still
 * open these can't be chosen, and anyone who already has one can't swap out of
 * it, so nobody gets to act on a result they've seen.
 */
export function startedTeamIds(
  fixtures: { homeTeamId: string; awayTeamId: string; kickoff: Date | null; played: boolean }[],
  now: Date
): Set<string> {
  return new Set(
    fixtures
      .filter((f) => f.played || (f.kickoff !== null && f.kickoff.getTime() <= now.getTime()))
      .flatMap((f) => [f.homeTeamId, f.awayTeamId])
  );
}
