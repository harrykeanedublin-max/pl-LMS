import nodemailer from "nodemailer";

/** True once the sending account's details are set (see .env.example). */
export function emailIsConfigured(): boolean {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

export async function sendLoginCodeEmail(to: string, code: string): Promise<void> {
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
  await transport.sendMail({
    from: { name: "Not LMS 2", address: user },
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
