import type { Fixture, Team } from "@prisma/client";
import { findMovedFixtures } from "@/lib/schedule";
import { formatIrishKickoff } from "@/lib/time";

type FixtureWithTeams = Fixture & { homeTeam: Team; awayTeam: Team };

/** Warns about matches played well away from the rest of the gameweek. Renders nothing in a normal week. */
export default function MovedFixtures({ fixtures, now }: { fixtures: FixtureWithTeams[]; now: Date }) {
  const { early, late } = findMovedFixtures(fixtures);
  if (early.length === 0 && late.length === 0) return null;

  const started = (f: FixtureWithTeams) => f.played || (f.kickoff !== null && f.kickoff <= now);
  const label = (f: FixtureWithTeams) =>
    `${f.homeTeam.name} v ${f.awayTeam.name} (${formatIrishKickoff(f.kickoff)})`;

  return (
    <div className="mb-6 rounded-md border border-mustard bg-mustard/10 px-4 py-3 text-sm text-ink">
      <p className="font-medium">Moved matches this gameweek</p>
      <ul className="mt-1 list-disc pl-5 space-y-1">
        {early.map((f) => (
          <li key={f.id}>
            {label(f)}:{" "}
            {started(f)
              ? "already played, so neither team can be picked."
              : "played early. Pick either team before kickoff, after that the pick is locked."}
          </li>
        ))}
        {late.map((f) => (
          <li key={f.id}>{label(f)}: played later. You can pick either team, but the points come later.</li>
        ))}
      </ul>
    </div>
  );
}
