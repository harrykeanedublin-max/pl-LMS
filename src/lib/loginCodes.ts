import { createHmac, randomInt, timingSafeEqual } from "crypto";
import { z } from "zod";
import { prisma } from "./db";
import { emailIsConfigured, sendLoginCodeEmail } from "./email";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const CODE_LIFETIME_MS = 10 * MINUTE;
const RESEND_AFTER_MS = MINUTE;
const MAX_ATTEMPTS = 5;
const MAX_CODES_PER_EMAIL_PER_HOUR = 5;
// Across everyone. Protects the sending account's daily limit if someone
// hammers the form with made-up addresses.
const MAX_CODES_PER_DAY = 300;

type Result = { error?: string };

const emailSchema = z.email().max(254);

/** Lower-cased, trimmed address, or null if it isn't a valid one. */
export function parseEmail(raw: unknown): string | null {
  const parsed = emailSchema.safeParse(String(raw ?? "").trim().toLowerCase());
  return parsed.success ? parsed.data : null;
}

// Codes are short, so a plain hash could be reversed by trying them all. Keying
// it with the session secret means a leaked database alone isn't enough.
function hashCode(email: string, code: string): string {
  return createHmac("sha256", process.env.SESSION_SECRET ?? "").update(`${email}:${code}`).digest("hex");
}

/** Emails a fresh 6-digit code. Any earlier code for the address stops working. */
export async function sendLoginCode(email: string): Promise<Result & { alreadySent?: boolean }> {
  if (!emailIsConfigured()) {
    return { error: "Email sign-in isn't set up yet. Use your name and passcode instead." };
  }

  const now = Date.now();
  await prisma.loginCode.deleteMany({ where: { createdAt: { lt: new Date(now - 24 * HOUR) } } });

  const [recent, sentToday] = await Promise.all([
    prisma.loginCode.findMany({
      where: { email, createdAt: { gt: new Date(now - HOUR) } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.loginCode.count(),
  ]);
  if (recent[0] && now - recent[0].createdAt.getTime() < RESEND_AFTER_MS) {
    return {
      error: "A code was sent less than a minute ago. Use that one, or wait a moment before asking again.",
      alreadySent: true,
    };
  }
  if (recent.length >= MAX_CODES_PER_EMAIL_PER_HOUR) {
    return { error: "Too many codes requested for this email. Try again in an hour." };
  }
  if (sentToday >= MAX_CODES_PER_DAY) {
    return { error: "Too many codes sent today. Ask the organiser for help." };
  }

  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const row = await prisma.loginCode.create({
    data: { email, codeHash: hashCode(email, code), expiresAt: new Date(now + CODE_LIFETIME_MS) },
  });
  try {
    await sendLoginCodeEmail(email, code);
  } catch (err) {
    console.error("Sending a sign-in code failed:", err instanceof Error ? err.message : err);
    // Leave nothing behind, so a retry isn't held up by the one-minute wait.
    await prisma.loginCode.deleteMany({ where: { id: row.id } });
    return { error: "Couldn't send the email. Try again shortly, or ask the organiser for help." };
  }
  return {};
}

/** Checks a code against the latest one sent to this address. A code only works once. */
export async function checkLoginCode(email: string, rawCode: unknown): Promise<Result> {
  const code = String(rawCode ?? "").replace(/\D/g, "");
  const expired = { error: "That code has expired. Ask for a new one." };

  const latest = await prisma.loginCode.findFirst({ where: { email }, orderBy: { createdAt: "desc" } });
  if (!latest) return expired;

  // Count the attempt first, in one conditional update, so parallel guesses
  // can't get past the limit.
  const counted = await prisma.loginCode.updateMany({
    where: { id: latest.id, attempts: { lt: MAX_ATTEMPTS }, expiresAt: { gt: new Date() } },
    data: { attempts: { increment: 1 } },
  });
  if (counted.count === 0) return expired;

  const matches = timingSafeEqual(Buffer.from(hashCode(email, code)), Buffer.from(latest.codeHash));
  if (!matches) return { error: "That code isn't right. Check the latest email and try again." };

  // Spend it. The row stays (expired) so it still counts towards the hourly limit.
  const spent = await prisma.loginCode.updateMany({
    where: { id: latest.id, expiresAt: { gt: new Date() } },
    data: { expiresAt: new Date(0) },
  });
  return spent.count === 1 ? {} : expired;
}
