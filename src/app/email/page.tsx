import Link from "next/link";
import { requirePlayer } from "@/lib/auth";
import { confirmEmailAction } from "@/app/login/actions";
import EmailCodeForm from "@/components/EmailCodeForm";

export default async function EmailPage() {
  const player = await requirePlayer();

  return (
    <div className="max-w-sm mx-auto">
      <h1 className="font-display text-xl text-ink mb-1">{player.email ? "Change your email" : "Add your email"}</h1>
      <p className="text-sub mb-6 break-words">
        {player.email
          ? `You currently sign in with ${player.email}.`
          : "You'll use it to sign in from now on, so there's no passcode to remember. Only the organiser can see it."}
      </p>
      <EmailCodeForm verifyAction={confirmEmailAction} submitLabel="Save email" />
      <Link href="/" className="mt-6 inline-block py-2 text-sm text-sub hover:underline">
        Not now
      </Link>
    </div>
  );
}
