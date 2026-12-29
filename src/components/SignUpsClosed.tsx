import { startAgainAction } from "@/app/login/actions";

export default function SignUpsClosed({ email }: { email: string }) {
  return (
    <div className="max-w-sm mx-auto">
      <h1 className="font-display text-xl text-ink mb-1">Sign-ups are closed</h1>
      <p className="text-sub mb-6 break-words">
        This round has already started, and no player uses {email}. If you&apos;re already playing, try the email
        you signed up with, or ask the organiser.
      </p>
      <form action={startAgainAction} className="text-sm">
        <button type="submit" className="py-2 text-forest hover:underline">
          Use a different email
        </button>
      </form>
    </div>
  );
}
