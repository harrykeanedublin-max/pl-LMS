"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "./CreditsRoll.module.css";

export interface Credit {
  role: string;
  name: string;
}

const BUTTON =
  "flex min-h-12 items-center justify-center border-[3px] border-white bg-[#0b1030] px-3 text-[11px] whitespace-nowrap text-white hover:text-[#ffd84a]";

/** End-of-game credits: names scroll up a night sky behind a pixel-art pitch. */
export default function CreditsRoll({ credits, fontClass }: { credits: Credit[]; fontClass: string }) {
  const [paused, setPaused] = useState(false);

  return (
    <section
      className={`${fontClass} relative -mx-4 -my-8 flex h-[calc(100svh-59px)] min-h-[30rem] flex-col overflow-hidden bg-[#0b1030] text-white sm:mx-auto sm:my-0 sm:max-w-md`}
    >
      <Scenery />

      <div className="relative flex flex-col items-center gap-3 px-4 pb-3 pt-6">
        <Trophy />
        <h1 className="text-center text-2xl text-[#ffd84a] [text-shadow:3px_3px_0_#b3261e]">NOT LMS 2</h1>
      </div>

      <div className={`${styles.window} relative flex-1`}>
        <div
          className={`${styles.roll} ${paused ? styles.paused : ""} flex flex-col gap-11 px-6 py-4 text-center uppercase`}
        >
          {credits.map(({ role, name }) => (
            <div key={role} className="flex flex-col gap-3">
              <p className="text-xs leading-relaxed text-[#7fe0ff]">{role}</p>
              <p className="text-sm leading-relaxed">{name}</p>
            </div>
          ))}
          <p className="text-sm leading-loose text-[#ffd84a]">
            Thank you
            <br />
            for playing
          </p>
        </div>
      </div>

      {/* Leaves the pitch showing below the names. */}
      <div className="relative flex h-46 shrink-0 items-end justify-center gap-3 px-4 pb-5">
        <button type="button" onClick={() => setPaused(!paused)} className={`${BUTTON} ${styles.pause}`}>
          {paused ? "PLAY" : "PAUSE"}
        </button>
        <Link href="/" className={BUTTON}>
          BACK TO GAME
        </Link>
      </div>
    </section>
  );
}

function Trophy() {
  return (
    <svg aria-hidden="true" width="64" height="64" viewBox="0 0 16 16" shapeRendering="crispEdges">
      <path
        fill="#ffd84a"
        d="M4 1h8v6h-8zM5 7h6v1h-6zM6 8h4v1h-4zM7 9h2v3h-2zM5 12h6v1h-6zM4 13h8v2h-8zM2 2h2v1h-2zM2 3h1v2h-1zM3 5h1v1h-1zM12 2h2v1h-2zM13 3h1v2h-1zM12 5h1v1h-1z"
      />
      <path fill="#ffffff" d="M5 2h1v4h-1z" />
      <path fill="#c07a16" d="M10 2h1v5h-1zM8 9h1v3h-1zM10 13h2v2h-2z" />
    </svg>
  );
}

function Scenery() {
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 195 300"
        preserveAspectRatio="xMidYMin slice"
        shapeRendering="crispEdges"
        className="absolute inset-0 h-full w-full"
      >
        <path
          fill="#8fa0ff"
          d="M14 40h1v1h-1zM40 92h1v1h-1zM71 22h1v1h-1zM103 70h1v1h-1zM150 34h1v1h-1zM178 88h1v1h-1zM24 160h1v1h-1zM168 150h1v1h-1zM9 230h1v1h-1zM186 214h1v1h-1z"
        />
        <path
          fill="#ffffff"
          d="M30 60h2v2h-2zM120 28h2v2h-2zM164 116h2v2h-2zM12 122h2v2h-2zM182 180h2v2h-2zM16 202h2v2h-2z"
        />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 195 92"
        preserveAspectRatio="xMidYMax slice"
        shapeRendering="crispEdges"
        className="absolute bottom-0 left-0 h-46 w-full"
      >
        <path
          fill="#1b2560"
          d="M0 22h12v-8h10v5h14v-10h16v6h12v-9h18v7h16v-10h14v8h18v-6h14v9h16v-7h18v5h12v-6h5v38h-195z"
        />
        <path
          fill="#ffd84a"
          d="M6 26h1v2h-1zM18 22h1v2h-1zM44 16h1v2h-1zM74 14h1v2h-1zM108 12h1v2h-1zM140 20h1v2h-1zM170 21h1v2h-1zM186 20h1v2h-1z"
        />
        <path fill="#1f7a3d" d="M0 38h195v54h-195z" />
        <path fill="#2b9450" d="M0 38h195v9h-195zM0 58h195v11h-195zM0 82h195v10h-195z" />
        <path
          fill="#7f8fd8"
          d="M74 6h1v32h-1zM82 6h1v32h-1zM90 6h1v32h-1zM98 6h1v32h-1zM106 6h1v32h-1zM114 6h1v32h-1zM120 6h1v32h-1zM70 12h55v1h-55zM70 20h55v1h-55zM70 28h55v1h-55z"
        />
        <path fill="#ffffff" d="M68 4h2v36h-2zM125 4h2v36h-2zM68 4h59v2h-59z" />
      </svg>
    </>
  );
}
