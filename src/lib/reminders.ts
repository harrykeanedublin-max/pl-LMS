import { prisma } from "./db";
import { sendReminderEmails, type Reminder } from "./email";
import { getRound } from "./round";
import { formatIrishTime, isSameIrishDay } from "./time";

const APP_URL = "https://notlms2.vercel.app";

export interface ReminderSummary {
  gameweek: number | null;
  sent: number;
  failed: number;
}

/**
 * On the day of a deadline, emails every player who still hasn't picked. Runs
 * each morning and does nothing on other days. Each gameweek is only ever
 * reminded about once, even if the job runs twice.
 */
export async function sendDeadlineReminders(now = new Date()): Promise<ReminderSummary> {
  const nothing = { gameweek: null, sent: 0, failed: 0 };
  const gameweek = await prisma.gameweek.findFirst({
    where: { isLocked: false, deadline: { gt: now } },
    orderBy: { number: "asc" },
  });
  if (!gameweek || !isSameIrishDay(gameweek.deadline, now)) return nothing;

  const claimed = await prisma.gameweek.updateMany({
    where: { id: gameweek.id, remindersSentAt: null },
    data: { remindersSentAt: now },
  });
  if (claimed.count === 0) return nothing;

  const [round, players] = await Promise.all([
    getRound(now),
    prisma.player.findMany({
      where: { email: { not: null }, wantsReminders: true, picks: { none: { gameweekId: gameweek.id } } },
    }),
  ]);

  const time = formatIrishTime(gameweek.deadline);
  const reminders: Reminder[] = players.map((player) => ({
    to: player.email!,
    subject: `Gameweek ${gameweek.number}: make your pick by ${time} today`,
    text: [
      `Hi ${player.name.split(" ")[0]},`,
      "",
      `You haven't picked a team for gameweek ${gameweek.number} yet. The deadline is ${time} today.`,
      ...(!round.hasStarted && player.goalsPrediction === null
        ? ["You also need to make your goals prediction before you can save your pick."]
        : []),
      "",
      `Make your pick: ${APP_URL}/pick`,
      "",
      "If you miss the deadline, you'll be given the first team alphabetically that you haven't used. It scores zero.",
      "",
      `Don't want these reminders? Turn them off here: ${APP_URL}/email`,
    ].join("\n"),
  }));

  const { sent, failed } = await sendReminderEmails(reminders);
  return { gameweek: gameweek.number, sent, failed };
}
