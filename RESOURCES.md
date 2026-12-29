# Food Rescue Network Resources

## Knowledge

- [Local README](./README.md)  
  The project's own rescue flow, folder map, setup, migrations, and checks. Use first for the system's intended behavior.
- [Local product brief](./PRODUCT.md)  
  The product purpose, users, and principles. Use when connecting code decisions to user value.
- [Local data model](./prisma/schema.prisma)  
  The authoritative vocabulary for users, donations, NGO candidates, rescue assignments, status events, and notifications.
- [Local donation service](./lib/donations/service.ts)  
  The main application-level workflow for creating donations, asking the nearest NGOs, resolving their answers, and NGO self-pickup.
- [Local rescue service](./lib/rescue/service.ts)  
  The main workflow for volunteer offers, expiry/reassignment, geofence arrival, OTP pickup, location updates, and delivery confirmation.
- [Next.js App Router guide](https://nextjs.org/docs/app/getting-started)  
  Official explanation of the App Router, server/client components, route handlers, layouts, and data fetching. Use for framework vocabulary.
- [Next.js Route Handlers](https://nextjs.org/docs/app/guides/backend-for-frontend)  
  Official guidance for request handlers under `app/**/route.ts`, the boundary used by this project's JSON APIs.
- [Prisma transactions](https://www.prisma.io/docs/orm/prisma-client/queries/transactions)  
  Official explanation of atomic and interactive transactions. Use when explaining why a status change, its history row, and its notifications are written together.
- [NextAuth.js callbacks](https://next-auth.js.org/configuration/callbacks)  
  Official v4 documentation for copying user identity and role from a JWT into the session. Use with `lib/auth/options.ts`.
- [Ably JavaScript Pub/Sub](https://ably.com/docs/getting-started/javascript)  
  Official guide to channels, publishing, and subscribing. Use with `lib/realtime/`, where messages only tell open pages to refetch.
- [PostgreSQL explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html)  
  Official explanation of row locks (`SELECT … FOR UPDATE`) and advisory locks. Use when explaining how concurrent decisions are kept safe.
- [MDN Geolocation `getCurrentPosition()`](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/getCurrentPosition)  
  A trusted web-platform reference for browser location tracking and permission requirements. Use with the volunteer location tracker.

## Wisdom (Communities)

- No community has been selected yet. Later, a placement mentor, project teammate, or moderated developer community can be used to practice explaining the architecture and reviewing trade-offs.

## Gaps

- We have not yet established the user's prior level in JavaScript, React, TypeScript, SQL, or system design.
