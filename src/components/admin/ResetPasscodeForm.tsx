"use client";

import { useActionState, useState } from "react";
import { resetPlayerPasscodeAction, type ActionState } from "@/app/admin/actions";

const initialState: ActionState = {};

export default function ResetPasscodeForm({ playerId }: { playerId: string }) {
  const [open, setOpen] = useState(false);
  const boundAction = resetPlayerPasscodeAction.bind(null, playerId);
  const [state, formAction, pending] = useActionState(boundAction, initialState);

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-sub hover:underline">
        Set passcode
      </button>
    );
  }

  return (
    <form action={formAction} className="flex flex-col items-start gap-2">
      <input
        name="passcode"
        type="text"
        placeholder="New passcode"
        required
        minLength={4}
        className="w-28 rounded-md border border-line px-2 py-1 text-sm"
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-forest text-cream px-2 py-1 text-sm hover:bg-forest-dark disabled:opacity-50"
      >
        {pending ? "Saving…" : "Set"}
      </button>
      {state.error && <span className="text-xs text-red-600">{state.error}</span>}
      {state.success && <span className="text-xs text-forest">{state.success}</span>}
    </form>
  );
}
