"use client";

import { useActionState } from "react";
import { requestCodeAction, type CodeFormState, type FormState } from "@/app/login/actions";
import Field, { SubmitButton } from "@/components/Field";

/** Asks for an email, sends it a code, then hands both to `verifyAction`. */
export default function EmailCodeForm({
  verifyAction,
  submitLabel,
}: {
  verifyAction: (prev: FormState, formData: FormData) => Promise<FormState>;
  submitLabel: string;
}) {
  const [request, requestAction, requesting] = useActionState<CodeFormState, FormData>(requestCodeAction, {});
  const [verify, submitCode, verifying] = useActionState<FormState, FormData>(verifyAction, {});

  if (!request.sentTo) {
    return (
      <form action={requestAction} className="flex flex-col gap-4">
        <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={request.email} />
        {request.error && <p className="text-sm text-red-600">{request.error}</p>}
        <SubmitButton pending={requesting} busy="Sending…">
          Email me a code
        </SubmitButton>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-ink break-words">
        We&apos;ve sent a 6-digit code to {request.sentTo}. It can take a minute. If it&apos;s not there, check
        your spam folder.
      </p>
      <form action={submitCode} className="flex flex-col gap-4">
        <input type="hidden" name="email" value={request.sentTo} />
        <Field label="Code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={10} autoFocus />
        {verify.error && <p className="text-sm text-red-600">{verify.error}</p>}
        <SubmitButton pending={verifying} busy="Checking…">
          {submitLabel}
        </SubmitButton>
      </form>
      <form action={requestAction} className="flex flex-col items-start gap-2 text-sm">
        <input type="hidden" name="email" value={request.sentTo} />
        {request.error && <p className="text-red-600">{request.error}</p>}
        <div className="flex gap-4">
          <button type="submit" disabled={requesting} className="py-2 text-forest hover:underline">
            {requesting ? "Sending…" : "Send a new code"}
          </button>
          <button type="submit" name="changeEmail" value="1" disabled={requesting} className="py-2 text-sub hover:underline">
            Use a different email
          </button>
        </div>
      </form>
    </div>
  );
}
