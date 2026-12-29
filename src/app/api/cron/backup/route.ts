import { NextRequest, NextResponse } from "next/server";
import { emailBackup } from "@/lib/emailBackup";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    return NextResponse.json({ ok: true, backup: await emailBackup() });
  } catch (err) {
    console.error("Weekly backup failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ ok: false, error: "Backup failed" }, { status: 500 });
  }
}
