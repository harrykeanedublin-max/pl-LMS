import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import ConfigForm from "@/components/admin/ConfigForm";
import StartNewRoundForm from "@/components/admin/StartNewRoundForm";

export default async function AdminConfigPage() {
  await requireAdmin();
  const config = await prisma.poolConfig.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton" },
  });
  const split: Record<string, number> = JSON.parse(config.payoutSplit);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-xl text-ink">Pool settings</h1>
      <ConfigForm
        key={`${config.firstGameweek}:${config.numGameweeks}`}
        poolName={config.poolName}
        entryFeeEuro={config.entryFeeEuro}
        firstGameweek={config.firstGameweek}
        numGameweeks={config.numGameweeks}
        splitFirst={Math.round((split["1"] ?? 0) * 100)}
        splitSecond={Math.round((split["2"] ?? 0) * 100)}
        splitThird={Math.round((split["3"] ?? 0) * 100)}
      />
      <section>
        <h2 className="font-display text-sm text-ink mb-3">Start a new round</h2>
        <StartNewRoundForm />
      </section>
    </div>
  );
}
