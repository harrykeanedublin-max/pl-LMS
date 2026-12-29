"use client";

import { useActionState } from "react";
import { saveGoalsPredictionAction, type PickFormState } from "@/app/actions/picks";

export default function GoalsPredictionForm({ current, max }: { current: number | null; max: number }) {
  const [state, formAction, pending] = useActionState<PickFormState, FormData>(saveGoalsPredictionAction, {});

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="flex items-end gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-ink">Total goals</span>
          <input
            name="goals"
            type="number"
            inputMode="numeric"
            min={1}
            max={max}
            step={1}
            required
            defaultValue={current ?? undefined}
            className="min-h-12 w-32 rounded-md border border-line bg-cream/50 px-3 py-2 text-base"
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="min-h-12 rounded-md bg-forest text-cream px-6 py-2 text-sm font-medium hover:bg-forest-dark disabled:opacity-50"
        >
          {pending ? "Saving…" : current === null ? "Save prediction" : "Update prediction"}
        </button>
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.success && <p className="text-sm text-forest">{state.success}</p>}
    </form>
  );
}
