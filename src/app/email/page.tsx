import Link from "next/link";
import { requirePlayer } from "@/lib/auth";
import { confirmEmailAction, toggleRemindersAction } from "@/app/login/actions";
import EmailCodeForm from "@/components/EmailCodeForm";

export default async function EmailPage() {
  const player = await requirePlayer();

  return (
    <div className="max-w-sm mx-auto">
      {player.email && (
        <section className="mb-10">
          <h2 className="font-display text-xl text-ink mb-1">Deadline reminders</h2>
          <p className="text-sub mb-4">
            {player.wantsReminders
              ? "On. We'll email you on the morning of a deadline if you haven't picked yet."
              : "Off. You won't get an email if you haven't picked."}
          </p>
          <form action={toggleRemindersAction}>
            <button
              type="submit"
              className="min-h-11 rounded-md border border-forest px-4 text-sm font-medium text-forest hover:bg-forest hover:text-cream"
            >
              {player.wantsReminders ? "Turn reminders off" : "Turn reminders on"}
            </button>
          </form>
        </section>
      )}
      <h1 className="font-display text-xl text-ink mb-1">{player.email ? "Change your email" : "Add your email"}</h1>
      <p className="text-sub mb-6 break-words">
        {player.email
          ? `You currently sign in with ${player.email}.`
          : "You'll use it to sign in from now on, so there's no passcode to remember. Only the organiser can see it."}
      </p>
      <EmailCodeForm verifyAction={confirmEmailAction} submitLabel="Save email" />
      <Link href="/" className="mt-6 inline-block py-2 text-sm text-sub hover:underline">
        {player.email ? "Back to home" : "Not now"}
      </Link>
    </div>
  );
}
