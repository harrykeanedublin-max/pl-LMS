import Link from "next/link";
import type { ChipType } from "@prisma/client";
import { requirePlayer } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { emailIsConfigured } from "@/lib/email";
import { startedTeamIds } from "@/lib/schedule";
import { pointsForPick, resultForTeam, type RankedRow } from "@/lib/scoring";
import { loadStandings } from "@/lib/standings";
import { formatIrishKickoff } from "@/lib/time";
import Countdown from "@/components/Countdown";
import TeamCrest from "@/components/TeamCrest";

const CHIP_NAME: Record<ChipType, string> = {
  DOUBLE_UP: "Double up",
  GAMBLE: "Gamble",
  CLEAN_SHEET: "Clean sheet",
};
const OUTCOME = { WIN: "Won", DRAW: "Drew", LOSS: "Lost" } as const;

function ordinal(n: number): string {
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${suffix}`;
}

function gapToLeader(me: RankedRow, leader: RankedRow): string {
  if (me.place === 1) return me.isJoint ? "Level at the top" : "In the lead";
  const gap = leader.points - me.points;
  return gap === 0 ? "Level on points" : `${gap} behind`;
}

function LeaderRow({ row, isMe }: { row: RankedRow; isMe: boolean }) {
  return (
    <li className={`flex gap-2 py-2 ${isMe ? "-mx-2 rounded bg-mustard-light/50 px-2 font-bold" : ""}`}>
      <span className="w-9 shrink-0">
        {row.place}
        {row.isJoint && "="}
      </span>
      <span className="min-w-0 flex-1 truncate">
        {row.playerName}
        {isMe && " (you)"}
      </span>
      <span className="font-bold">{row.points}</span>
    </li>
  );
}

export default async function HomePage() {
  const player = await requirePlayer();
  const now = new Date();

  const [{ round, rows }, gameweek, config, recent] = await Promise.all([
    loadStandings(now),
    prisma.gameweek.findFirst({
      where: { isLocked: false, deadline: { gt: now } },
      orderBy: { number: "asc" },
      include: {
        fixtures: true,
        picks: { where: { playerId: player.id }, include: { team: true }, orderBy: { createdAt: "asc" } },
        chipUsages: { where: { playerId: player.id } },
      },
    }),
    prisma.poolConfig.findUnique({ where: { id: "singleton" } }),
    // Weeks already closed for picks; this week's own pick is in the panel at the top.
    prisma.pick.findMany({
      where: {
        playerId: player.id,
        gameweek: { OR: [{ isLocked: true }, { deadline: { lte: now } }] },
      },
      orderBy: [{ gameweek: { number: "desc" } }, { createdAt: "asc" }],
      take: 3,
      include: {
        team: true,
        gameweek: { include: { fixtures: true, chipUsages: { where: { playerId: player.id } } } },
      },
    }),
  ]);

  const picks = gameweek?.picks ?? [];
  const chip = gameweek?.chipUsages[0]?.chipType;
  const started = startedTeamIds(gameweek?.fixtures ?? [], now);
  const pickIsLocked = picks.some((p) => started.has(p.teamId));
  const needsPrediction = !round.hasStarted && round.startsAt !== null && player.goalsPrediction === null;

  const me = rows.find((row) => row.playerId === player.id);
  const anyResults = rows.some((row) => row.playedPicks > 0);
  const top = rows.slice(0, 5);

  return (
    <div className="flex flex-col gap-8">
      <section className="-mx-4 -mt-8 bg-forest px-4 py-5 text-cream sm:mx-0 sm:mt-0 sm:rounded-lg sm:px-6">
        {gameweek ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-sm text-line">Gameweek {gameweek.number} closes in</p>
                <h1 className="mt-1 font-display text-4xl leading-tight">
                  <Countdown deadline={gameweek.deadline.getTime()} serverNow={now.getTime()} />
                </h1>
              </div>
              <p className="shrink-0 text-right text-sm text-line">{formatIrishKickoff(gameweek.deadline)}</p>
            </div>

            {picks.length > 0 ? (
              <div className="flex items-center justify-between gap-3 rounded-md bg-forest-dark py-2 pl-4 pr-2">
                <div className="min-w-0">
                  <p className="text-sm text-line">
                    Your pick{chip ? `, ${CHIP_NAME[chip].toLowerCase()}` : ""}
                  </p>
                  <p className="text-lg font-bold">{picks.map((p) => p.team.name).join(" and ")}</p>
                </div>
                <Link
                  href="/pick"
                  className="flex min-h-11 shrink-0 items-center rounded-md border border-line px-4 font-bold hover:bg-forest"
                >
                  {pickIsLocked ? "View" : "Change"}
                </Link>
              </div>
            ) : (
              <Link
                href="/pick"
                className="flex min-h-13 items-center justify-center rounded-md bg-mustard-light text-lg font-bold text-ink hover:bg-cream"
              >
                {needsPrediction ? "Predict goals and make your pick" : "Make your pick"}
              </Link>
            )}
            {!round.hasStarted && player.goalsPrediction !== null && (
              <p className="text-sm text-line">
                Your goals prediction is {player.goalsPrediction}.{" "}
                <Link href="/pick" className="inline-block py-1 text-cream underline">
                  Change it
                </Link>
              </p>
            )}
          </div>
        ) : (
          <>
            <h1 className="font-display text-2xl">No open gameweek</h1>
            <p className="mt-1 text-sm text-line">There&apos;s nothing to pick right now. Check back soon.</p>
          </>
        )}
      </section>

      {((!player.email && emailIsConfigured()) || !player.paid) && (
        <div className="flex flex-col gap-2 rounded-md border border-mustard bg-mustard/10 px-4 py-3 text-sm text-forest-dark">
          {!player.email && emailIsConfigured() && (
            <p>
              <Link href="/email" className="font-medium underline">
                Add your email
              </Link>{" "}
              to sign in with a code from now on, instead of a passcode.
            </p>
          )}
          {!player.paid && (
            <p>
              You&apos;re marked as not yet paid. Sort your €{config?.entryFeeEuro ?? 20} entry with the organiser.
            </p>
          )}
        </div>
      )}

      {me && anyResults && (
        <section className="flex items-baseline justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2 className="font-display text-4xl text-ink">
              {me.points} {Math.abs(me.points) === 1 ? "pt" : "pts"}
            </h2>
            <p className="text-ink/75">
              You&apos;re {me.isJoint && "joint "}
              {ordinal(me.place)} of {rows.length}
            </p>
          </div>
          <p className="shrink-0 text-ink/75">{gapToLeader(me, rows[0])}</p>
        </section>
      )}

      {recent.length > 0 && (
        <section>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-ink">
              {recent.length === 1 ? "Your last pick" : `Your last ${recent.length} picks`}
            </h2>
            <Link href="/pick#all" className="py-2 text-sm text-forest underline">
              All my picks
            </Link>
          </div>
          <ul className="mt-1 grid grid-cols-3 gap-2">
            {recent.map((pick) => {
              const fixture = pick.gameweek.fixtures.find(
                (f) => f.homeTeamId === pick.teamId || f.awayTeamId === pick.teamId
              );
              const result = fixture ? resultForTeam(fixture, pick.teamId) : null;
              const chips = new Set(pick.gameweek.chipUsages.map((c) => c.chipType));
              const points = pointsForPick(result, chips, pick.autoAssigned);
              return (
                <li
                  key={pick.id}
                  className="flex min-w-0 flex-col gap-0.5 rounded-md border border-line bg-cream px-2 py-3 text-sm text-ink/75"
                >
                  <span className="flex items-center justify-between">
                    GW {pick.gameweek.number}
                    <TeamCrest src={pick.team.crestUrl} name={pick.team.name} />
                  </span>
                  <span className="hyphens-auto break-words text-[13px] font-bold leading-tight tracking-tight text-ink">
                    {pick.team.name}
                  </span>
                  <span>
                    {result ? `${OUTCOME[result.outcome]} ${result.goalsFor}-${result.goalsAgainst}` : "Not played"}
                  </span>
                  {pick.autoAssigned ? (
                    <span>Missed deadline</span>
                  ) : (
                    chips.size > 0 && <span>{CHIP_NAME[[...chips][0]]}</span>
                  )}
                  <span className="mt-auto pt-1 font-display text-xl text-ink">
                    {points === null ? "–" : points > 0 ? `+${points}` : points}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-ink">Top 5</h2>
          <Link href="/standings" className="py-2 text-sm text-forest underline">
            Full table
          </Link>
        </div>
        {anyResults ? (
          <ol className="flex flex-col divide-y divide-dashed divide-line border-t border-dashed border-line text-ink">
            {top.map((row) => (
              <LeaderRow key={row.playerId} row={row} isMe={row.playerId === player.id} />
            ))}
            {me && !top.includes(me) && <LeaderRow row={me} isMe />}
          </ol>
        ) : (
          <p className="text-ink/75">
            {rows.length} {rows.length === 1 ? "player has" : "players have"} joined. The leaders will show here
            once the first results are in.
          </p>
        )}
      </section>
    </div>
  );
}
