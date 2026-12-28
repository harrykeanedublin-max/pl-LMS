import { cookies } from "next/headers";
import { getIronSession, type IronSession } from "iron-session";

export interface SessionData {
  playerId?: string;
  playerName?: string;
  isAdmin?: boolean;
  /** Set between a new player confirming their email and choosing their name. */
  verifiedEmail?: string;
}

const sessionPassword = process.env.SESSION_SECRET;
if (!sessionPassword || sessionPassword.length < 32) {
  throw new Error(
    "SESSION_SECRET env var must be set to a random string of at least 32 characters"
  );
}

export const sessionOptions = {
  cookieName: "pl_pickem_session",
  password: sessionPassword,
  // Long enough that signing in once lasts a whole round of the pool.
  ttl: 60 * 60 * 24 * 180,
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
  },
};

export async function getSession(): Promise<IronSession<SessionData>> {
  const cookieStore = await cookies();
  return getIronSession<SessionData>(cookieStore, sessionOptions);
}
