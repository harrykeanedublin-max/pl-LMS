import nodemailer from "nodemailer";

/** True once the sending account's details are set (see .env.example). */
export function emailIsConfigured(): boolean {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

function connect() {
  const user = process.env.GMAIL_USER?.trim();
  // Google displays app passwords in groups of four; the spaces aren't part of it.
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  if (!user || !pass) throw new Error("GMAIL_USER and GMAIL_APP_PASSWORD must be set to send email");

  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return { transport, from: { name: "Not LMS 2", address: user } };
}

export async function sendLoginCodeEmail(to: string, code: string): Promise<void> {
  const { transport, from } = connect();
  await transport.sendMail({
    from,
    to: { name: "", address: to },
    subject: `${code} is your Not LMS 2 sign-in code`,
    text: [
      `Your Not LMS 2 sign-in code is ${code}`,
      "",
      "It works for 10 minutes. Don't share it with anyone.",
      "If you didn't ask for this, you can ignore this email.",
    ].join("\n"),
  });
}

/** Sends a backup from the app's account to itself, so it never leaves that inbox. */
export async function sendBackupEmail(backup: {
  filename: string;
  content: string;
  takenAt: Date;
  summary: string;
}): Promise<void> {
  const { transport, from } = connect();
  const date = backup.takenAt.toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "Europe/Dublin" });
  await transport.sendMail({
    from,
    to: from,
    subject: `Not LMS 2 backup, ${date}`,
    text: [
      `Backup of the Not LMS 2 pool: ${backup.summary}.`,
      "",
      "The attached file can be used to restore the app if something goes wrong.",
      "It contains players' names and email addresses, so don't forward it.",
    ].join("\n"),
    attachments: [{ filename: backup.filename, content: backup.content, contentType: "application/json" }],
  });
}

export interface Reminder {
  to: string;
  subject: string;
  text: string;
}

/** Sends one email per player, so nobody sees anyone else's address. One failing doesn't stop the rest. */
export async function sendReminderEmails(reminders: Reminder[]): Promise<{ sent: number; failed: number }> {
  let failed = 0;
  for (const { to, subject, text } of reminders) {
    try {
      const { transport, from } = connect();
      await transport.sendMail({ from, to: { name: "", address: to }, subject, text });
    } catch (err) {
      failed += 1;
      console.error("A deadline reminder failed:", err instanceof Error ? err.message : err);
    }
  }
  return { sent: reminders.length - failed, failed };
}
