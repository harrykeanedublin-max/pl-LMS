import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/db";
import LoginForm from "@/components/LoginForm";
import RegisterForm from "@/components/RegisterForm";
import SignUpsClosed from "@/components/SignUpsClosed";
import { getRound } from "@/lib/round";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();

  if (session.playerId) {
    const player = await prisma.player.findUnique({ where: { id: session.playerId } });
    // Only redirect away if the session actually points at a real player. A stale
    // cookie referencing a deleted player falls through to the form below instead
    // of bouncing forever between "/" (which would also fail this lookup) and here;
    // signing in or registering again overwrites the stale cookie.
    if (player) redirect("/");
  }

  const { hasStarted } = await getRound();
  if (session.verifiedEmail) {
    // The form itself stays reachable at /login?admin for the organiser's admin code.
    return hasStarted && !("admin" in (await searchParams)) ? (
      <SignUpsClosed email={session.verifiedEmail} />
    ) : (
      <RegisterForm email={session.verifiedEmail} />
    );
  }

  return <LoginForm signUpsOpen={!hasStarted} />;
}
