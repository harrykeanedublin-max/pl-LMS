"use client";

import { useActionState } from "react";
import { registerAction, startAgainAction, type FormState } from "@/app/login/actions";
import Field, { SubmitButton } from "@/components/Field";

export default function RegisterForm({ email }: { email: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(registerAction, {});

  return (
    <div className="max-w-sm mx-auto">
      <h1 className="font-display text-xl text-ink mb-1">Join the pool</h1>
      <p className="text-sub mb-6 break-words">
        {email} is confirmed, but no player uses it yet. If you&apos;ve played before, don&apos;t create a second
        player: start again and use your passcode.
      </p>
      <form action={formAction} className="flex flex-col gap-4">
        <Field label="First name" name="firstName" autoComplete="given-name" />
        <Field label="Last name" name="lastName" autoComplete="family-name" />
        <Field
          label="Admin code (optional)"
          name="adminCode"
          type="password"
          autoComplete="off"
          required={false}
          hint="Only the pool organiser needs this."
        />
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        <SubmitButton pending={pending} busy="Creating…">
          Create player
        </SubmitButton>
      </form>
      <form action={startAgainAction} className="mt-4 text-sm">
        <button type="submit" className="py-2 text-forest hover:underline">
          Start again
        </button>
      </form>
    </div>
  );
}
