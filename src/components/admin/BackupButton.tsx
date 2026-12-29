"use client";

import { useActionState } from "react";
import { emailBackupAction, type ActionState } from "@/app/admin/actions";

const initialState: ActionState = {};

export default function BackupButton() {
  const [state, formAction, pending] = useActionState(emailBackupAction, initialState);

  return (
    <form action={formAction} className="flex flex-col items-start gap-2">
      <button
        type="submit"
        disabled={pending}
        className="rounded-md border border-forest text-forest px-4 py-2 text-sm font-medium hover:bg-forest hover:text-cream disabled:opacity-50"
      >
        {pending ? "Sending…" : "Email a backup now"}
      </button>
      <span className="text-xs text-sub">
        Sends a copy of all players, picks, chips, fixtures and results to the app&apos;s own Gmail account. Also
        runs automatically every Tuesday morning.
      </span>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.success && <p className="text-sm text-forest">{state.success}</p>}
    </form>
  );
}
