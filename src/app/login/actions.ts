"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Player } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { requirePlayer, verifyPasscode } from "@/lib/auth";
import { getRound } from "@/lib/round";
import { checkLoginCode, parseEmail, sendLoginCode } from "@/lib/loginCodes";

export interface FormState {
  error?: string;
}

export interface CodeFormState extends FormState {
  /** Set once a code is on its way, which moves the form on to asking for it. */
  sentTo?: string;
  /** What was typed, so an error doesn't clear the box. */
  email?: string;
}

async function signIn(player: Player) {
  const session = await getSession();
  session.playerId = player.id;
  session.playerName = player.name;
  session.isAdmin = player.isAdmin;
  delete session.verifiedEmail;
  await session.save();
}

/**
 * Sends a code to any valid address, whether or not a player has it, so the
 * form doesn't reveal who's in the pool.
 */
export async function requestCodeAction(prev: CodeFormState, formData: FormData): Promise<CodeFormState> {
  if (formData.get("changeEmail")) return {};
  const email = parseEmail(formData.get("email"));
  if (!email) return { error: "Enter a valid email address.", email: String(formData.get("email") ?? "") };

  const { error, alreadySent } = await sendLoginCode(email);
  // Stay on (or go to) the code step if there's an earlier code they can still use.
  if (error) return { error, email, sentTo: alreadySent || prev.sentTo === email ? email : undefined };
  return { sentTo: email };
}

/** Signs in the player with this email, or moves a new one on to choosing their name. */
export async function verifyCodeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = parseEmail(formData.get("email"));
  if (!email) return { error: "Enter a valid email address." };
  const { error } = await checkLoginCode(email, formData.get("code"));
  if (error) return { error };

  const player = await prisma.player.findUnique({ where: { email } });
  if (player) {
    await signIn(player);
    redirect("/");
  }

  const session = await getSession();
  delete session.playerId;
  delete session.playerName;
  delete session.isAdmin;
  session.verifiedEmail = email;
  await session.save();
  redirect("/login");
}

/** Final sign-up step. The email was proven by code and is held in the encrypted session. */
export async function registerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await getSession();
  const email = session.verifiedEmail;
  if (!email) redirect("/login");

  const clean = (value: FormDataEntryValue | null) => String(value ?? "").trim().replace(/\s+/g, " ");
  const firstName = clean(formData.get("firstName"));
  const lastName = clean(formData.get("lastName"));
  const adminCode = String(formData.get("adminCode") ?? "");

  if (!firstName || !lastName) {
    return { error: "Enter both your first and last name." };
  }
  const name = `${firstName} ${lastName}`;
  if (name.length > 40) {
    return { error: "Your full name must be 40 characters or fewer." };
  }

  const nameLower = name.toLowerCase();
  const isAdmin = Boolean(adminCode) && adminCode === process.env.ADMIN_SETUP_CODE;
  // Admins can still be added, so the organiser can't be shut out.
  if (!isAdmin && (await getRound()).hasStarted) {
    return { error: "Sign-ups are closed, because this round has already started." };
  }

  const existing = await prisma.player.findUnique({ where: { nameLower } });
  if (existing) {
    // Someone from an earlier round, back for a new one: let them carry on under
    // the same name. Never for an admin, a player who already has an email, or
    // one with picks in this round, as a name alone doesn't prove who they are.
    const claimed = await prisma.player.updateMany({
      where: { id: existing.id, email: null, isAdmin: false, picks: { none: {} } },
      data: { name, email, isAdmin, passcodeHash: null },
    });
    if (claimed.count === 0) {
      return { error: "Someone already plays under that name. Try adding a middle initial, or ask the organiser." };
    }
    await signIn(await prisma.player.findUniqueOrThrow({ where: { id: existing.id } }));
    redirect("/");
  }

  await signIn(await prisma.player.create({ data: { name, nameLower, email, isAdmin } }));
  redirect("/");
}

export async function startAgainAction() {
  const session = await getSession();
  session.destroy();
  redirect("/login");
}

/**
 * Name and passcode sign-in, for players who haven't added an email yet. Admins
 * can always use it, so a problem with sending email can't lock them out.
 */
export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim();
  const passcode = String(formData.get("passcode") ?? "");

  const player = await prisma.player.findUnique({ where: { nameLower: name.toLowerCase() } });
  if (!player) {
    return { error: "No player found with that name." };
  }
  if (!player.passcodeHash || (player.email && !player.isAdmin)) {
    return { error: "You're set up to sign in with your email. Use that instead." };
  }

  const valid = await verifyPasscode(passcode, player.passcodeHash);
  if (!valid) {
    return { error: "Wrong passcode." };
  }

  await signIn(player);
  redirect(player.email ? "/" : "/email");
}

/** Attaches an email to the signed-in player, once they've proved it's theirs. */
export async function confirmEmailAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requirePlayer();
  const email = parseEmail(formData.get("email"));
  if (!email) return { error: "Enter a valid email address." };
  const { error } = await checkLoginCode(email, formData.get("code"));
  if (error) return { error };

  const taken = await prisma.player.findUnique({ where: { email } });
  if (taken && taken.id !== me.id) return { error: "Another player already uses that email." };

  await prisma.player.update({ where: { id: me.id }, data: { email } });
  redirect("/");
}

export async function toggleRemindersAction() {
  const me = await requirePlayer();
  await prisma.player.update({ where: { id: me.id }, data: { wantsReminders: !me.wantsReminders } });
  revalidatePath("/email");
}

export async function logoutAction() {
  "use server";
  const session = await getSession();
  session.destroy();
  redirect("/login");
}
