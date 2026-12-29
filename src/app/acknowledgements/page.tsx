import type { Metadata } from "next";
import { Press_Start_2P } from "next/font/google";
import { requirePlayer } from "@/lib/auth";
import CreditsRoll, { type Credit } from "@/components/CreditsRoll";

const pixel = Press_Start_2P({ weight: "400", subsets: ["latin"] });

export const metadata: Metadata = { title: "Acknowledgements | Not LMS 2" };

const CREDITS: Credit[] = [
  { role: "Executive producer", name: "Harry Keane" },
  { role: "Director", name: "Harry Keane" },
  { role: "Game design", name: "Harry Keane" },
  { role: "Lead programmer", name: "Harry Keane" },
  { role: "Chief visionary", name: "Harry Keane" },
  { role: "Music and sound", name: "Harry Keane" },
  { role: "Creative director", name: "Harry Keane" },
  {
    role: "Creator of the much maligned and permanently sunset Desmond Chip",
    name: "Tom Muldowney",
    note: "May God have mercy on his soul",
  },
];

export default async function AcknowledgementsPage() {
  await requirePlayer();
  return <CreditsRoll credits={CREDITS} fontClass={pixel.className} />;
}
