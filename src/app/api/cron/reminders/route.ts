import { NextRequest, NextResponse } from "next/server";
import { emailIsConfigured } from "@/lib/email";
import { sendDeadlineReminders } from "@/lib/reminders";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!emailIsConfigured()) return NextResponse.json({ ok: false, error: "Email isn't set up" }, { status: 500 });

  try {
    return NextResponse.json({ ok: true, ...(await sendDeadlineReminders()) });
  } catch (err) {
    console.error("Deadline reminders failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ ok: false, error: "Reminders failed" }, { status: 500 });
  }
}
