# Food Rescue Network

Routes surplus food from donors to nearby NGOs, carried by volunteers.

1. A **donor** reports food, a pickup point and a deadline.
2. The three nearest **NGOs** in range are asked. The first to accept gets it, and each one that declines is replaced by the next nearest.
3. The nearest free **volunteer** gets a 45-second offer. If they decline or let it expire, the next nearest is asked. If nobody is left, the NGO can search again or collect the food itself.
4. The volunteer's phone reports its position. Two accurate fixes at least 20 seconds apart within 125 m of the destination count as arrival.
5. At the pickup, the donor reads out a six-digit code that the volunteer enters. When the food reaches the NGO, the NGO confirms receipt.

If a volunteer goes quiet before collecting the food, the NGO can release them and search again.

## Stack

Next.js (App Router), React, Prisma with PostgreSQL, NextAuth credentials, Ably, MapLibre with OpenStreetMap tiles, Tailwind CSS and Base UI.

## Run it

You need Node 22+ and a PostgreSQL database.

```bash
cp .env.example .env   # then fill it in
npm install
npm run db:deploy      # apply migrations
npm run dev
```

Sign up once per role in separate browser profiles. To simulate a volunteer travelling, set the location in Chrome DevTools under **More tools → Sensors**.

## Where things are

| Path | Contents |
| --- | --- |
| `app/` | Pages, and thin JSON routes under `app/api` |
| `lib/api.ts` | Authentication, validation and error handling shared by every route |
| `lib/donations/service.ts` | Reporting food, asking NGOs, self-pickup |
| `lib/rescue/service.ts` | Volunteer offers, arrival, pickup code, delivery |
| `lib/matching.ts` | Ranking NGOs and volunteers by distance |
| `lib/realtime/` | Ably channels |
| `prisma/schema.prisma` | Data model |

The database is the source of truth. Ably messages only tell open pages to refetch, and pages also poll every 30 seconds, so the app works without Ably, just less promptly. There is no worker: page loads and API calls expire overdue offers and pass them on.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

The rescue-flow tests need a throwaway database, which they **truncate**, and are skipped without one:

```bash
docker run --rm -d --name food-ngo-test -p 55432:5432 -e POSTGRES_PASSWORD=pg postgres:17
export TEST_DATABASE_URL=postgres://postgres:pg@127.0.0.1:55432/postgres
POSTGRES_URL_NON_POOLING=$TEST_DATABASE_URL npm run db:deploy
npm test
```

## Deploy

`vercel.json` runs the app in Singapore, next to the database. If the database moves, change the region too: every request makes several queries, so distance is slow.

On Vercel, set the variables from `.env.example` and run `npm run db:deploy` against the production database before each release that adds a migration.
