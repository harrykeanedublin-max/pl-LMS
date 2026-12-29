# PL LMS

A weekly Premier League LMS for a group of friends. Each gameweek every
player picks one PL team they think will win (never the same team twice across the
pool). Wins score 3 points, draws 1, losses 0. Three one-time chips add variety:

- **Double up** — pick two teams in one gameweek instead of one.
- **Gamble** — that gameweek's pick scores win 6 / draw 0 / loss -3 instead of the normal scoring.
- **Clean sheet** — +2 points if your picked team doesn't concede.

Players level on points at the end are separated by a goals prediction, made before the
round's first deadline: closest to the total goals in the round's matches wins the tie
([src/lib/round.ts](src/lib/round.ts)). Sign-ups close at that same deadline.

Players sign in with their email: the app sends a 6-digit code, and signing in lasts 180
days. Players from before email sign-in use their name and passcode once more, then add
their email (or the organiser adds it from `/admin/players`). Admins keep a passcode as a
fallback in case email stops sending. The pool organiser signs
up with the `ADMIN_SETUP_CODE` to get admin rights, then manages gameweeks, fixtures,
results, teams, and who's paid from `/admin`.

## Local setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and fill in:
   - `DATABASE_URL` / `DIRECT_URL` — a Postgres connection string (see below)
   - `SESSION_SECRET` — a random 64-char hex string (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
   - `GMAIL_USER` / `GMAIL_APP_PASSWORD` — the Gmail account sign-in codes are sent from (see `.env.example`)
   - `ADMIN_SETUP_CODE` — a one-time code you'll enter when you register, to become admin
3. Push the schema and seed the 20 PL teams:
   ```
   npx prisma migrate dev --name init
   npm run db:seed
   ```
4. Run the app: `npm run dev`, then open http://localhost:3000
5. Register as the first player using your `ADMIN_SETUP_CODE` to get admin access,
   then go to `/admin` to create gameweeks and add that week's fixtures.

## Database

This app uses Postgres via Prisma. A free option that works well with Vercel:

1. Create a project at [neon.com](https://neon.com) (free tier).
2. Copy the pooled connection string into `DATABASE_URL`, and the direct
   (non-pooled) connection string into `DIRECT_URL`. If your provider only gives
   you one string, use it for both.

## Deploying to Vercel

1. Push this repo to GitHub.
2. Import it into [vercel.com](https://vercel.com/new).
3. Add the same environment variables from your `.env` (`DATABASE_URL`,
   `DIRECT_URL`, `SESSION_SECRET`, `ADMIN_SETUP_CODE`, `FOOTBALL_DATA_API_KEY`,
   `CRON_SECRET`) in the Vercel project settings.
4. Set the build command to run migrations first: `npx prisma migrate deploy && next build`.
5. Deploy. Run `npm run db:seed` once (locally, pointed at the production
   `DATABASE_URL`) to seed the 20 PL teams.
6. Vercel reads [vercel.json](vercel.json) automatically and schedules the
   daily fixture/result sync — nothing extra to configure there, just make
   sure Cron Jobs are enabled for the project (they are by default on Hobby).

## Fixture &amp; result sync

Fixtures, kickoff times, and results can sync automatically from
[football-data.org](https://www.football-data.org/) instead of being typed in
by hand:

- A free API key from football-data.org goes in `FOOTBALL_DATA_API_KEY`.
- `CRON_SECRET` is a random string you generate yourself; it authorizes the
  scheduled job (Vercel sends it automatically once set).
- The sync ([src/lib/sync.ts](src/lib/sync.ts)) runs once a day via Vercel Cron
  ([src/app/api/cron/sync/route.ts](src/app/api/cron/sync/route.ts),
  configured in [vercel.json](vercel.json)) and can also be triggered any time
  from `/admin` ("Sync fixtures & results now").
- It also creates gameweeks for you — any in the
  round's range (`PoolConfig.firstGameweek` onwards, `numGameweeks` of them)
  that don't exist yet, matched against
  football-data.org's matchday number, with the deadline set 30 minutes before
  that gameweek's first kickoff. Matches brought forward to well before the
  rest (e.g. for a cup final) are ignored when working that out. It never backfills a gameweek whose deadline
  would already have passed (e.g. matchdays played before the pool started).
- If a fixture gets rearranged (TV pick, postponement) before its deadline
  passes, the sync moves the deadline to match — but only for a gameweek it
  created itself. The moment you create a gameweek by hand, or edit a
  deadline yourself from `/admin/gameweeks/[id]`, the sync leaves that
  gameweek's deadline alone from then on (it still keeps its fixtures/results
  in sync).
- Teams are matched by name the first time (using each team's name, short
  code, and aliases from `/admin/teams`), and the match is remembered
  (`Team.externalId`) so later syncs don't need to re-match by name.
- The free football-data.org plan is rate-limited (10 requests/minute) and
  covers this comfortably at once a day.

Once a match has kicked off, its teams can't be picked for that gameweek and
existing picks of them are locked, even if the gameweek itself is still open.
The pick page lists any matches moved well before or after the rest. See
[src/lib/schedule.ts](src/lib/schedule.ts).

## Deadline reminders

Every morning a job checks whether the next deadline is that day. If so, it
emails each player who hasn't picked yet, once per gameweek. Players can turn
this off on `/email`. See [src/lib/reminders.ts](src/lib/reminders.ts).

## Starting a new round

`/admin/config` has a "Start a new round" form. It deletes all gameweeks,
fixtures, results, picks and chips, clears everyone's paid flag, sets the new
gameweek range (e.g. 20 to 38), then syncs fixtures. Player logins and teams
are kept. There is no undo, so back up first if the old round matters.

## Backing up the database

Neon's free plan only keeps 6 hours of point-in-time restore history, so
the app emails a full backup to its own Gmail account (`GMAIL_USER`) every
Tuesday morning, and `/admin` has a button to send one at any time. Passcode
hashes are left out of emailed backups, so after restoring one, admins need to
set their fallback passcode again. To restore, download the attachment and use
`db:restore` below.

There's also a manual backup, run from a computer:

```bash
npm run db:backup
```

Dumps every table to a timestamped JSON file under `backups/` (gitignored -
it contains player emails and passcode hashes, never commit it). Worth running before
any risky manual change to the production database.

```bash
npm run db:restore -- backups/backup-2026-09-20T12-00-00-000Z.json
```

Shows what it would restore without changing anything. Add `--confirm` to
actually run it - this **replaces every row in every table**, so only do
that if you're sure.

## Notes

- The seeded team list ([prisma/seed.ts](prisma/seed.ts)) reflects one Premier League
  season's clubs — promotion/relegation will make it stale eventually. Fix it any
  time from `/admin/teams` without touching code.
- Team crests are looked up automatically from Wikipedia's public API
  ([src/lib/crests.ts](src/lib/crests.ts)) whenever a team is added, and can be
  retried per-team from `/admin/teams` ("Refresh crest") if one is missing or wrong.
  Crests are third-party club trademarks, used here only for identification in a
  private, non-commercial pool among friends.
- Picks and chip choices can be changed freely up until a gameweek's deadline. The
  admin locks or sets the deadline for each gameweek.
- The app tracks who has paid their entry as a simple flag (`/admin/players`) — it
  doesn't move real money. Collect the €20 entries yourselves (bank transfer, etc.)
  and mark players paid once you've received it.
