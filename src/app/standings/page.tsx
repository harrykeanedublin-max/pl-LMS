import { ChipType } from "@prisma/client";
import { requirePlayer } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { loadStandings } from "@/lib/standings";

const CHIP_ICON: Record<ChipType, string> = {
  [ChipType.DOUBLE_UP]: "2x",
  [ChipType.GAMBLE]: "🎲",
  [ChipType.CLEAN_SHEET]: "🧤",
};

export default async function StandingsPage() {
  await requirePlayer();

  const [{ round, rows }, paidPlayers, config] = await Promise.all([
    loadStandings(),
    prisma.player.count({ where: { paid: true } }),
    prisma.poolConfig.findUnique({ where: { id: "singleton" } }),
  ]);
  const pot = paidPlayers * (config?.entryFeeEuro ?? 20);
  const anyResults = rows.some((row) => row.playedPicks > 0);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-xl text-ink mb-1">Standings</h1>
        <p className="text-sub text-sm">
          Pot so far: €{pot} ({paidPlayers} paid entries × €{config?.entryFeeEuro ?? 20})
        </p>
        {round.hasStarted && (
          <p className="text-sub text-sm">
            {round.isComplete
              ? `Final goals total: ${round.goals}. Level players are split by the closest prediction.`
              : `Goals so far: ${round.goals}. Level players share a place until the round ends, then the closest goals prediction goes ahead.`}
          </p>
        )}
      </div>

      <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="text-left text-sub border-b border-line">
            <th className="py-2 pr-4">#</th>
            <th className="py-2 pr-4">Player</th>
            <th className="py-2 pr-4">Points</th>
            <th className="py-2 pr-4">Pending</th>
            {round.hasStarted && <th className="py-2 pr-4">Goals prediction</th>}
            <th className="py-2 pr-4">Chips used</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.playerId}
              className={`border-b border-dashed border-line ${anyResults && row.place === 1 ? "bg-mustard/15" : ""}`}
            >
              <td className="py-2 pr-4 text-sub">
                {row.place}
                {row.isJoint && "="}
              </td>
              <td className="py-2 pr-4 font-medium">
                {anyResults && row.place === 1 && <span className="mr-1">🏆</span>}
                {row.playerName}
              </td>
              <td className="py-2 pr-4 font-semibold">{row.points}</td>
              <td className="py-2 pr-4 text-sub">{row.pendingPicks || ""}</td>
              {round.hasStarted && <td className="py-2 pr-4 text-sub">{row.goalsPrediction ?? "None"}</td>}
              <td className="py-2 pr-4">
                {row.chipsUsed.map((c) => (
                  <span key={c} title={c} className="mr-1">
                    {CHIP_ICON[c]}
                  </span>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}
