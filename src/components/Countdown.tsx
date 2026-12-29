"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatTimeLeft } from "@/lib/time";

/** Time left until a deadline. Reloads the page's data once it passes, so the next gameweek shows. */
export default function Countdown({ deadline, serverNow }: { deadline: number; serverNow: number }) {
  // Starts from the server's clock so the first render matches the page it sent.
  const [now, setNow] = useState(serverNow);
  const router = useRouter();

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 15_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  const passed = now >= deadline;
  useEffect(() => {
    if (passed) router.refresh();
  }, [passed, router]);

  return <>{formatTimeLeft(deadline - now)}</>;
}
