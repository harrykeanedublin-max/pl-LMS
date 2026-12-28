"use client";

import { useActionState, useState } from "react";
import { loginAction, verifyCodeAction, type FormState } from "@/app/login/actions";
import EmailCodeForm from "@/components/EmailCodeForm";
import Field, { SubmitButton } from "@/components/Field";

export default function LoginForm() {
  const [usePasscode, setUsePasscode] = useState(false);
  const [state, formAction, pending] = useActionState<FormState, FormData>(loginAction, {});

  return (
    <div className="max-w-sm mx-auto">
      <h1 className="font-display text-xl text-ink mb-1">Sign in</h1>
      <p className="text-sub mb-6">
        {usePasscode
          ? "Sign in with your old passcode, then add your email so you won't need it again."
          : "Enter your email and we'll send you a code. New players can join this way too."}
      </p>

      {usePasscode ? (
        <form action={formAction} className="flex flex-col gap-4">
          <Field label="Name" name="name" autoComplete="username" hint="Your first and last name, as you signed up." />
          <Field label="Passcode" name="passcode" type="password" autoComplete="current-password" />
          {state.error && <p className="text-sm text-red-600">{state.error}</p>}
          <SubmitButton pending={pending} busy="Signing in…">
            Sign in
          </SubmitButton>
        </form>
      ) : (
        <EmailCodeForm verifyAction={verifyCodeAction} submitLabel="Sign in" />
      )}

      <div className="mt-8 border-t border-line pt-4 text-sm">
        {!usePasscode && (
          <p className="text-sub">Already playing but haven&apos;t added your email? Use your passcode one last time.</p>
        )}
        <button type="button" onClick={() => setUsePasscode(!usePasscode)} className="py-2 text-forest hover:underline">
          {usePasscode ? "Sign in with email instead" : "Sign in with a passcode"}
        </button>
      </div>
    </div>
  );
}
