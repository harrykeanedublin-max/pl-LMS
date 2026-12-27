"use client";

import { useActionState, useState } from "react";
import { removePlayerAction, type ActionState } from "@/app/admin/actions";

const initialState: ActionState = {};

export default function RemovePlayerButton({ playerId, playerName }: { playerId: string; playerName: string }) {
  const [open, setOpen] = useState(false);
  const boundAction = removePlayerAction.bind(null, playerId);
  const [state, formAction, pending] = useActionState(boundAction, initialState);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sub hover:text-red-600 hover:underline">
        Remove
      </button>
    );
  }

  return (
    <form action={formAction} className="flex flex-col items-start gap-2 w-24 sm:w-48">
      <span className="text-xs text-ink">
        Delete {playerName}, their login and all picks for good?
      </span>
      <span className="flex flex-col sm:flex-row items-start gap-2 sm:gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md border border-red-600 text-red-600 px-2 py-1 text-sm hover:bg-red-600 hover:text-cream disabled:opacity-50"
        >
          {pending ? "Removing…" : "Yes, remove"}
        </button>
        <button type="button" onClick={() => setOpen(false)} disabled={pending} className="text-sub hover:underline">
          Cancel
        </button>
      </span>
      {state.error && <span className="text-xs text-red-600">{state.error}</span>}
    </form>
  );
}
