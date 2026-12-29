"use server";

import { revalidatePath } from "next/cache";
import { ChipType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requirePlayer } from "@/lib/auth";
import { startedTeamIds } from "@/lib/schedule";
import { getRound, MAX_GOALS_PREDICTION } from "@/lib/round";

export interface PickFormState {
  error?: string;
  success?: string;
}

const CHIP_LABELS: Record<ChipType, string> = {
  [ChipType.DOUBLE_UP]: "double up",
  [ChipType.GAMBLE]: "gamble",
  [ChipType.CLEAN_SHEET]: "clean sheet",
};

/** Saves the tie-break prediction. Can be changed until the round's first deadline. */
export async function saveGoalsPredictionAction(_prev: PickFormState, formData: FormData): Promise<PickFormState> {
  const player = await requirePlayer();
  const raw = String(formData.get("goals") ?? "").trim();
  const goals = Number(raw);
  if (!/^\d+$/.test(raw) || goals < 1 || goals > MAX_GOALS_PREDICTION) {
    return { error: `Enter a whole number from 1 to ${MAX_GOALS_PREDICTION}.` };
  }
  if ((await getRound()).hasStarted) {
    return { error: "The round has started, so predictions are closed." };
  }

  await prisma.player.update({ where: { id: player.id }, data: { goalsPrediction: goals } });
  revalidatePath("/");
  revalidatePath("/pick");
  return { success: "Prediction saved." };
}

export async function submitPicksAction(
  gameweekId: string,
  _prev: PickFormState,
  formData: FormData
): Promise<PickFormState> {
  const player = await requirePlayer();

  const gameweek = await prisma.gameweek.findUnique({
    where: { id: gameweekId },
    include: { fixtures: true },
  });
  if (!gameweek) return { error: "Gameweek not found." };
  if (gameweek.isLocked || gameweek.deadline.getTime() <= Date.now()) {
    return { error: "The deadline for this gameweek has passed." };
  }

  if (player.goalsPrediction === null && !(await getRound()).hasStarted) {
    return { error: "Make your goals prediction first, then save your pick." };
  }

  const chipRaw = String(formData.get("chip") ?? "");
  const chip: ChipType | null =
    chipRaw === ChipType.DOUBLE_UP || chipRaw === ChipType.GAMBLE || chipRaw === ChipType.CLEAN_SHEET
      ? chipRaw
      : null;
  const useDoubleUp = chip === ChipType.DOUBLE_UP;

  const team1 = String(formData.get("team1") ?? "");
  const team2 = useDoubleUp ? String(formData.get("team2") ?? "") : "";

  if (!team1) return { error: "Pick a team." };
  if (useDoubleUp && (!team2 || team2 === team1)) {
    return { error: "Pick two different teams to play the double up chip." };
  }

  const teamIds = useDoubleUp ? [team1, team2] : [team1];
  const chipsRequested: ChipType[] = chip ? [chip] : [];

  if (chip) {
    const existingChipUsages = await prisma.chipUsage.findMany({ where: { playerId: player.id } });
    const used = existingChipUsages.find((c) => c.chipType === chip);
    if (used && used.gameweekId !== gameweekId) {
      return { error: `You've already used your ${CHIP_LABELS[chip]} chip in a different gameweek.` };
    }
  }

  const existingPicks = await prisma.pick.findMany({ where: { playerId: player.id } });
  const started = startedTeamIds(gameweek.fixtures, new Date());
  if (existingPicks.some((p) => p.gameweekId === gameweekId && started.has(p.teamId))) {
    return { error: "Your team's match has already kicked off, so this pick can't be changed." };
  }
  for (const teamId of teamIds) {
    if (started.has(teamId)) {
      return { error: "That team's match in this gameweek has already kicked off. Pick another team." };
    }
    const usedPick = existingPicks.find((p) => p.teamId === teamId && p.gameweekId !== gameweekId);
    if (usedPick) {
      const team = await prisma.team.findUnique({ where: { id: teamId } });
      return { error: `You've already picked ${team?.name ?? "that team"} earlier this season.` };
    }
  }

  await prisma.$transaction([
    // Makes simultaneous saves (a double tap, two tabs) queue up, so the last one
    // replaces the others instead of leaving the player with two picks.
    prisma.$executeRaw`SELECT 1 FROM "Player" WHERE "id" = ${player.id} FOR UPDATE`,
    prisma.pick.deleteMany({ where: { playerId: player.id, gameweekId } }),
    prisma.chipUsage.deleteMany({ where: { playerId: player.id, gameweekId } }),
    ...teamIds.map((teamId) =>
      prisma.pick.create({ data: { playerId: player.id, gameweekId, teamId } })
    ),
    ...chipsRequested.map((chipType) =>
      prisma.chipUsage.create({ data: { playerId: player.id, gameweekId, chipType } })
    ),
  ]);

  revalidatePath("/");
  revalidatePath("/pick");
  return { success: "Pick saved." };
}
