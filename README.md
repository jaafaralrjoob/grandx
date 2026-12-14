# GrandX

GrandX is an Arabic-first, RTL esports community platform for Palestine, built with Next.js App Router.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Supabase setup

1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`supabase/schema.sql`](./supabase/schema.sql). This creates the tournament, registration, saved-tournament, and team tables, enables Row Level Security, and seeds the tournament directory.
3. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` using your project URL and publishable/anon key.
4. Configure the Supabase Auth site URL and redirect URLs for your local and deployed app origins. Email confirmation behavior is controlled in Supabase Auth settings.
5. Restart the Next.js server after setting environment variables.

Hosted Supabase's built-in email service has a low project-wide sending limit and restricts recipients. Configure custom SMTP under **Authentication → SMTP Settings** before opening registration to users; keep email confirmation enabled.

The browser uses only the public publishable/anon key. Row Level Security restricts saved tournaments and registrations to their owner; a database trigger atomically checks tournament status and capacity when a user registers. Never expose a Supabase service-role key in the browser.

Account signup/login, tournament registration and saved events, tournament listing, and team creation/listing are backed by Supabase. Player profiles, news, and notifications remain sample UI content; organizer/admin workflows are not implemented yet.

## Production checks

```bash
npm run lint
npm run build
```
