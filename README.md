# KINDLY

KINDLY is a volunteering platform for India. People find events near them, show up, and organisations run those events with reviewed profiles, check-in, and a record of hours. The live site is [https://www.kindly.co.in](https://www.kindly.co.in).

## Repo layout

- `frontend/` — Next.js 16 App Router (Tailwind, shadcn/ui, Supabase auth). Public pages, volunteer and organisation apps, admin.
- `backend/` — NestJS API (Supabase service role, Resend email, Razorpay). Deployed separately from the frontend.
- `backend/migrations/` — SQL files applied by hand in the Supabase SQL editor. Nothing in CI runs them.
- `.github/workflows/ci.yml` — typecheck for both apps on pull requests and pushes to `main`. It does not block the Vercel or Render deploys.

## Stack

- Frontend: Next.js 16, React 19, Tailwind, Supabase JS (auth), deployed on Vercel.
- Backend: NestJS 11, Supabase, Resend, Razorpay, deployed on Render.
- Database and auth: Supabase. Event auto-complete uses `pg_cron` (`backend/migrations/auto_complete_events_cron.sql`). The 24-hour volunteer reminder runs inside the Nest process.

## Local setup

Use Node 22. Install and run each app in its own directory.

```bash
cd frontend
npm ci
npm run dev
```

Frontend: [http://localhost:3000](http://localhost:3000).

```bash
cd backend
npm ci
npm run start:dev
```

Backend: [http://localhost:3001](http://localhost:3001).

Copy `frontend/.env.example` to `frontend/.env.local` and `backend/.env.example` to `backend/.env`. Use a dev Supabase project, not production. The examples list variable names and what each one does. Do not commit filled-in env files.

`npm run test:e2e` in `frontend/` runs the Playwright specs for the create-event wizard. They do not need the API. `npm test` in `backend/` runs Jest.

## Environment variables

Names only. Descriptions and which ones are required live in the example files.

Frontend (`frontend/.env.example`):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_API_URL`
- `API_URL`
- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SENTRY_DSN`
- `NEXT_PUBLIC_RAZORPAY_KEY_ID`

Backend (`backend/.env.example`):

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NODE_ENV`
- `FRONTEND_URL`
- `PORT`
- `RESEND_API_KEY`
- `EVENT_REMINDERS_ENABLED`
- `EVENT_REMINDERS_DISABLED`
- `OLA_MAPS_API_KEY`
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`
- `SENTRY_DSN`
- `CHROMIUM_PATH`

## Deploys

Merging to `main` deploys to production.

- Frontend: Vercel, from `main`.
- Backend: Render, from `main`.
- Database: apply new files in `backend/migrations/` yourself in the Supabase SQL editor for that project. Do this before relying on a feature that needs the new column or function. CI will not run SQL.

## CI

`.github/workflows/ci.yml` runs `npx tsc --noEmit` for the frontend (`tsconfig.json`) and the backend (`tsconfig.build.json`) on Node 22. It is informational and runs alongside the auto-deploys.

## Event reminder

Registered volunteers get an email when their published event starts in about 24 hours (a 20–28 hour window, checked every hour).

Before it can send in production:

1. Apply `backend/migrations/event_reminder_sent_at.sql` in Supabase. The column is what stops a second send.
2. `RESEND_API_KEY` must be set on Render. If it is missing, the job logs a warning and does not mark anyone as reminded.
3. The job only runs while the Nest process is up. A sleeping Render instance will miss the window.

Locally the job stays off unless `EVENT_REMINDERS_ENABLED=true`. `EVENT_REMINDERS_DISABLED=true` turns it off everywhere, including production.
