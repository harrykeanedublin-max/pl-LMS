"use client";

import { useActionState, useState } from "react";
import { setPlayerEmailAction, type ActionState } from "@/app/admin/actions";

export default function PlayerEmailForm({ playerId, email }: { playerId: string; email: string | null }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (prev, formData) => {
      const result = await setPlayerEmailAction(playerId, prev, formData);
      if (result.success) setOpen(false);
      return result;
    },
    {}
  );

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-left text-xs break-all text-sub hover:underline">
        {email ?? "Add email"}
      </button>
    );
  }

  return (
    <form action={formAction} className="flex flex-col items-start gap-2 w-48">
      <input
        name="email"
        type="email"
        defaultValue={email ?? ""}
        placeholder="name@example.com"
        aria-label="Email"
        required
        className="w-full rounded-md border border-line px-2 py-1 text-base"
      />
      <span className="flex gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-forest text-cream px-2 py-1 text-sm hover:bg-forest-dark disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-sub hover:underline">
          Cancel
        </button>
      </span>
      {state.error && <span className="text-xs text-red-600">{state.error}</span>}
    </form>
  );
}
