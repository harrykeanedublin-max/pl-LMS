"use client";

import { useActionState } from "react";
import { startNewRoundAction, type ActionState } from "@/app/admin/actions";

const initialState: ActionState = {};

export default function StartNewRoundForm() {
  const [state, formAction, pending] = useActionState(startNewRoundAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4 max-w-sm rounded-md border border-line p-4">
      <p className="text-sm text-sub">
        Permanently deletes every pick, chip, goals prediction, gameweek, fixture and result, and marks everyone as not paid.
        Player logins, teams and the other pool settings are kept.
      </p>
      <div className="flex gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-ink">First gameweek</span>
          <input
            name="firstGameweek"
            type="number"
            min={1}
            max={38}
            defaultValue={20}
            required
            className="w-28 rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-ink">Last gameweek</span>
          <input
            name="lastGameweek"
            type="number"
            min={1}
            max={38}
            defaultValue={38}
            required
            className="w-28 rounded-md border border-line px-3 py-2"
          />
        </label>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-ink">Type RESET to confirm</span>
        <input
          name="confirm"
          autoComplete="off"
          required
          className="rounded-md border border-line px-3 py-2"
        />
      </label>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.success && <p className="text-sm text-forest">{state.success}</p>}

      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-md border border-red-600 text-red-600 px-4 py-2 text-sm font-medium hover:bg-red-600 hover:text-cream disabled:opacity-50"
      >
        {pending ? "Resetting…" : "Delete and start new round"}
      </button>
    </form>
  );
}
